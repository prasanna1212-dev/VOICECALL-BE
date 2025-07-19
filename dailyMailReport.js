const fetch = require("node-fetch");
const nodemailer = require("nodemailer");
const { jsPDF } = require("jspdf");
const { autoTable } = require("jspdf-autotable"); 
const dayjs = require("dayjs");
const isBetween = require("dayjs/plugin/isBetween");
dayjs.extend(isBetween);
const fs = require("fs");
const path = require("path");
const cron = require("node-cron");
require("dotenv").config();
const pool = require("./db");
const { generateEmailHtml, generateWeeklyEmailHtml, generateMonthlyEmailHtml, generateNoCallsEmailHtml } = require('./emailTemplate');

const reportsDir = path.join(__dirname, 'reports');
if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir);
}

// ENV Variables
const EMAIL_TO = process.env.EMAIL_TO;
const SMTP_HOST = process.env.ZIMBRA_HOST_IP;
const SMTP_PORT = parseInt(process.env.ZIMBRA_PORT, 10) || 25;

// Asset paths
const kgnlogoPath = path.join(__dirname, "assets", "kgisledu.png");
const signaturePath = path.join(__dirname, "assets", "signature.jfif");

// Store cron jobs so we can cancel/reschedule
const cronJobs = {
    daily: null,
    weekly: null,
    monthly: null,
};

// Function to add header to any page
const addHeader = (pdf, pageWidth, pageHeight) => {
    const logoData = fs.readFileSync(kgnlogoPath).toString("base64");
    pdf.addImage(`data:image/png;base64,${logoData}`, "PNG", 10, 7, 50, 15);
    pdf.setFontSize(12);
    pdf.setTextColor(45, 54, 142);
    pdf.text("KGISL TRUST", 125, 10);
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 0);
    pdf.text("No.365, KGISL Campus, Thudiyalur Road,", 125, 16);
    pdf.text("Saravanampatti, Coimbatore - 641035", 125, 22);
    pdf.text("Email: info@kgisl.com", 125, 28);
    pdf.text("Website: www.kgisl.com", 125, 34);
};

// Function to add footer to any page
const addFooter = (pdf, pageWidth, pageHeight) => {
    const footerY = pageHeight - 35;
    pdf.setDrawColor(200, 0, 0);
    pdf.setLineWidth(0.3);
    pdf.line(10, footerY, pageWidth - 10, footerY);
    pdf.setFontSize(9);
    pdf.setTextColor(0, 0, 0);
    pdf.text(`Generated On: ${new Date().toLocaleString("en-IN")}`, 10, footerY + 7);

    const signatureData = fs.readFileSync(signaturePath).toString("base64");
    pdf.addImage(`data:image/jpeg;base64,${signatureData}`, "JPEG", pageWidth - 50, footerY + 2, 40, 12);
    pdf.setFontSize(9);
    pdf.setTextColor(30, 60, 120);
    pdf.text("Devaraj Palaniswamy", pageWidth - 50, footerY + 17);
    pdf.setFontSize(8);
    pdf.text("Group Senior Vice President", pageWidth - 50, footerY + 22);
};

const sendDailyVoiceLogReport = async () => {
    try {
        console.log("📞 Fetching voice logs...");
        const response = await fetch("http://172.16.32.125:5001/api/proxy/voicebroadcast/logs");
        const logs = await response.json();

        const todayDate = dayjs().format("YYYY-MM-DD");
        const todayLogs = logs.filter(
            (log) => log.time_start && dayjs(log.time_start).format("YYYY-MM-DD") === todayDate
        );

        // === NEW: If no logs, send a "no calls" email and return ===
        if (todayLogs.length === 0) {
            const transporter = nodemailer.createTransport({
                host: SMTP_HOST,
                port: SMTP_PORT,
                secure: false,
                tls: { rejectUnauthorized: false },
            });

            const emailDate = dayjs().format('MMMM D, YYYY');
            const htmlContent = generateNoCallsEmailHtml(emailDate, 'Daily', 'dailycall');

            await transporter.sendMail({
                from: "kgvoicecallproxy@kgisledu.in",
                to: EMAIL_TO,
                subject: `Daily Voice Call Proxy Report - ${todayDate} (No Calls)`,
                text: `No voice calls were made today (${todayDate}). No report is generated for today.`,
                html: htmlContent,
                attachments: [
                    {
                        filename: 'Daily.webp',
                        path: path.join(__dirname, 'assets', 'Daily.webp'),
                        cid: 'dailycall'
                    },
                ],
            });

            console.log("📧 No calls today. Sent 'no report' email to:", EMAIL_TO);
            return; // Stop further execution
        }

        console.log(`📝 Generating PDF report for ${todayDate} (${todayLogs.length} logs)...`);

        const pdf = new jsPDF("p", "mm", "a4");
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        // Header

        // Title
        pdf.setFontSize(18);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor("#505458");
        pdf.text("Voice Call Log Report", pageWidth / 2, 50, { align: "center" });

        pdf.setFontSize(12);
        pdf.setTextColor("#6c757d");
        pdf.setFont("helvetica", "normal");
        pdf.text(`Generated on ${todayDate}`, pageWidth / 2, 56, { align: "center" });

        // Watermark
        const centerX = pageWidth / 2;
        const centerY = pageHeight / 2 + 35;
        pdf.setTextColor(200, 200, 200);
        pdf.setFontSize(50);
        pdf.setFont("helvetica", "bold");
        pdf.saveGraphicsState();
        pdf.setGState(new pdf.GState({ opacity: 0.1 }));
        pdf.text("OFFICIAL COPY", centerX, centerY, { align: "center", angle: 45 });
        pdf.restoreGraphicsState();
        pdf.setTextColor(0, 0, 0);

        // Table data
        const tableData = todayLogs.map((log) => [
            // log.systemuniqueid || "-",
            log.contact_number || "-",
            log.name || "-",
            log.status || "-",
            log.report || "-",
            log.time_start || "-",
            log.time_connect || "-",
            log.time_end || "-",
            log.dtmf || "-",
            log.duration || "0",
        ]);

        autoTable(pdf,{
            startY: 65,
            head: [
                [
                    // "Unique ID",
                    "Contact Number", 
                    "Name",
                    "Status",
                    "Report",
                    "Start",
                    "Connect", 
                    "End",
                    "DTMF",
                    "Duration (s)",
                ],
            ],
            body: tableData,
            styles: { fontSize: 8, cellPadding: 3 },
            headStyles: { fillColor: [248, 249, 250], textColor: [80, 80, 80] },
            margin: { top: 40, bottom: 40 }, // Leave space for header and footer
            didDrawPage: function (data) {
                const doc = data.doc;
                const pageWidth = doc.internal.pageSize.getWidth();
                const pageHeight = doc.internal.pageSize.getHeight();

                addHeader(doc, pageWidth, pageHeight);
                addFooter(doc, pageWidth, pageHeight);

                doc.setFontSize(8);
                doc.setTextColor(100, 100, 100);
                doc.text(`Page ${data.pageNumber}`, pageWidth - 20, pageHeight - 10, { align: "right" });
            }
        });


        // Save PDF
        const pdfFileName = path.join(reportsDir, `Voice_Log_Report_${todayDate}.pdf`);
        fs.writeFileSync(pdfFileName, Buffer.from(pdf.output("arraybuffer")));

        console.log("✅ PDF generated:", pdfFileName);

        // Construct public URL for the PDF
        const serverHost = 'http://172.16.32.125:5001';
        const pdfUrl = `${serverHost}/reports/Voice_Log_Report_${todayDate}.pdf`;

        // Generate email HTML with download link
        const emailDate = dayjs().format('MMMM D, YYYY');
        const htmlContent = generateEmailHtml(emailDate, pdfUrl);

        // Send email
        const transporter = nodemailer.createTransport({
            host: SMTP_HOST,
            port: SMTP_PORT,
            secure: false,
            tls: { rejectUnauthorized: false },
        });

        await transporter.sendMail({
            from: "kgvoicecallproxy@kgisledu.in",
            to: EMAIL_TO,
            subject: `Daily Voice Call Proxy Report - ${todayDate}`,
            text: `Attached is the voice call Proxy API Usage report for ${todayDate}.`,
            html: htmlContent,
            attachments: [
                {
                    filename: `Voice_Log_Report_${todayDate}.pdf`,
                    path: pdfFileName,
                },
                {
                    filename: 'Daily.webp',
                    path: path.join(__dirname, 'assets', 'Daily.webp'),
                    cid: 'dailycall'
                },
            ],
        });

        console.log("📧 Email sent successfully to:", EMAIL_TO);
    } catch (err) {
        console.error("❌ Failed to generate or send report:", err.message);
    }
};

const sendWeeklyVoiceLogReport = async () => {
    try {
        console.log("📞 Fetching voice logs for weekly report...");

        const response = await fetch("http://172.16.32.125:5001/api/proxy/voicebroadcast/logs");
        const logs = await response.json();

        // Calculate last 7 days range (including today)
        const endDate = dayjs();
        const startDate = endDate.subtract(6, 'day');

        // Filter logs within last 7 days
        const weeklyLogs = logs.filter(log => {
            if (!log.time_start) return false;
            const logDate = dayjs(log.time_start);
            return logDate.isBetween(startDate.startOf('day'), endDate.endOf('day'), null, '[]');
        });

        const reportDate = `${startDate.format('MMM D')} - ${endDate.format('MMM D, YYYY')}`;
        console.log(`📝 Generating PDF report for week: ${reportDate} (${weeklyLogs.length} logs)...`);

        // === NEW: If no logs, send a "no calls" email and return ===
        if (weeklyLogs.length === 0) {
            const transporter = nodemailer.createTransport({
                host: SMTP_HOST,
                port: SMTP_PORT,
                secure: false,
                tls: { rejectUnauthorized: false },
            });

            const htmlContent = generateNoCallsEmailHtml(reportDate, 'Weekly', 'weeklycall');

            await transporter.sendMail({
                from: "kgvoicecallproxy@kgisledu.in",
                to: EMAIL_TO,
                subject: `Weekly Voice Call Proxy Report - ${reportDate} (No Calls)`,
                text: `No voice calls were made in the past week (${reportDate}). No report is generated for this week.`,
                html: htmlContent,
                attachments: [
                    {
                        filename: 'weekly.webp',
                        path: path.join(__dirname, 'assets', 'weekly.webp'),
                        cid: 'weeklycall'
                    },
                ],
            });

            console.log("📧 No calls this week. Sent 'no report' email to:", EMAIL_TO);
            return; // Stop further execution
        }

        const pdf = new jsPDF("p", "mm", "a4");
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
    

        // Title
        pdf.setFontSize(18);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor("#505458");
        pdf.text("Weekly Voice Call Log Report", pageWidth / 2, 50, { align: "center" });

        pdf.setFontSize(12);
        pdf.setTextColor("#6c757d");
        pdf.setFont("helvetica", "normal");
        pdf.text(`Week: ${reportDate}`, pageWidth / 2, 56, { align: "center" });

        // Watermark
        const centerX = pageWidth / 2;
        const centerY = pageHeight / 2 + 35;
        pdf.setTextColor(200, 200, 200);
        pdf.setFontSize(50);
        pdf.setFont("helvetica", "bold");
        pdf.saveGraphicsState();
        pdf.setGState(new pdf.GState({ opacity: 0.1 }));
        pdf.text("OFFICIAL COPY", centerX, centerY, { align: "center", angle: 45 });
        pdf.restoreGraphicsState();
        pdf.setTextColor(0, 0, 0);

        // Table data
        const tableData = weeklyLogs.map((log) => [
            // log.systemuniqueid || "-",
            log.contact_number || "-",
            log.name || "-",
            log.status || "-",
            log.report || "-",
            log.time_start || "-",
            log.time_connect || "-",
            log.time_end || "-",
            log.dtmf || "-",
            log.duration || "0",
        ]);

        autoTable(pdf,{
            startY: 65,
            head: [
                [
                    // "Unique ID",
                    "Contact Number",
                    "Name",
                    "Status",
                    "Report",
                    "Start",
                    "Connect", 
                    "End",
                    "DTMF",
                    "Duration (s)",
                ],
            ],
            body: tableData,
            styles: { fontSize: 8, cellPadding: 3 },
            headStyles: { fillColor: [248, 249, 250], textColor: [80, 80, 80] },
            margin: { top: 40, bottom: 40 }, // Leave space for header and footer
            didDrawPage: function (data) {
                const doc = data.doc;
                const pageWidth = doc.internal.pageSize.getWidth();
                const pageHeight = doc.internal.pageSize.getHeight();

                addHeader(doc, pageWidth, pageHeight);
                addFooter(doc, pageWidth, pageHeight);

                doc.setFontSize(8);
                doc.setTextColor(100, 100, 100);
                doc.text(`Page ${data.pageNumber}`, pageWidth - 20, pageHeight - 10, { align: "right" });
            }
        });

        // Save PDF
        const pdfFileName = path.join(reportsDir, `Voice_Log_Report_Weekly_${endDate.format('YYYY-MM-DD')}.pdf`);
        fs.writeFileSync(pdfFileName, Buffer.from(pdf.output("arraybuffer")));

        console.log("✅ Weekly PDF generated:", pdfFileName);

        // Construct public URL for the PDF
        const serverHost = 'http://172.16.32.125:5001';
        const pdfUrl = `${serverHost}/reports/Voice_Log_Report_Weekly_${endDate.format('YYYY-MM-DD')}.pdf`;

        // Generate email HTML with download link using weekly template
        const emailDate = reportDate;
        const htmlContent = generateWeeklyEmailHtml(emailDate, pdfUrl);

        // Send email
        const transporter = nodemailer.createTransport({
            host: SMTP_HOST,
            port: SMTP_PORT,
            secure: false,
            tls: { rejectUnauthorized: false },
        });

        await transporter.sendMail({
            from: "kgvoicecallproxy@kgisledu.in",
            to: EMAIL_TO,
            subject: `Weekly Voice Call Proxy Report - Week of ${endDate.format('MMM D, YYYY')}`,
            text: `Attached is the weekly voice call Proxy API Usage report for the week ${reportDate}.`,
            html: htmlContent,
            attachments: [
                {
                    filename: `Voice_Log_Report_Weekly_${endDate.format('YYYY-MM-DD')}.pdf`,
                    path: pdfFileName,
                },
                {
                    filename: 'weekly.webp',
                    path: path.join(__dirname, 'assets', 'weekly.webp'),
                    cid: 'weeklycall'
                },
            ],
        });

        console.log("📧 Weekly email sent successfully to:", EMAIL_TO);
    } catch (err) {
        console.error("❌ Failed to generate or send weekly report:", err.message);
    }
};

const sendMonthlyVoiceLogReport = async () => {
    try {
        console.log("📞 Fetching voice logs for monthly report...");

        const response = await fetch("http://172.16.32.125:5001/api/proxy/voicebroadcast/logs");
        const logs = await response.json();

        // Calculate current month range
        const endDate = dayjs();
        const startDate = endDate.startOf('month');

        // Filter logs within current month
        const monthlyLogs = logs.filter(log => {
            if (!log.time_start) return false;
            const logDate = dayjs(log.time_start);
            return logDate.isBetween(startDate.startOf('day'), endDate.endOf('day'), null, '[]');
        });

        const reportDate = startDate.format('MMMM YYYY');
        console.log(`📝 Generating PDF report for month: ${reportDate} (${monthlyLogs.length} logs)...`);

        // === NEW: If no logs, send a "no calls" email and return ===
        if (monthlyLogs.length === 0) {
            const transporter = nodemailer.createTransport({
                host: SMTP_HOST,
                port: SMTP_PORT,
                secure: false,
                tls: { rejectUnauthorized: false },
            });

            const htmlContent = generateNoCallsEmailHtml(reportDate, 'Monthly', 'monthlycall');

            await transporter.sendMail({
                from: "kgvoicecallproxy@kgisledu.in",
                to: EMAIL_TO,
                subject: `Monthly Voice Call Proxy Report - ${reportDate} (No Calls)`,
                text: `No voice calls were made in ${reportDate}. No report is generated for this month.`,
                html: htmlContent,
                attachments: [
                    {
                        filename: 'monthly.jpeg',
                        path: path.join(__dirname, 'assets', 'monthly.jpeg'),
                        cid: 'monthlycall'
                    },
                ],
            });

            console.log("📧 No calls this month. Sent 'no report' email to:", EMAIL_TO);
            return; // Stop further execution
        }

        const pdf = new jsPDF("p", "mm", "a4");
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

      

        // Title
        pdf.setFontSize(18);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor("#505458");
        pdf.text("Monthly Voice Call Log Report", pageWidth / 2, 50, { align: "center" });

        pdf.setFontSize(12);
        pdf.setTextColor("#6c757d");
        pdf.setFont("helvetica", "normal");
        pdf.text(`Month: ${reportDate}`, pageWidth / 2, 56, { align: "center" });

        // Watermark
        const centerX = pageWidth / 2;
        const centerY = pageHeight / 2 + 35;
        pdf.setTextColor(200, 200, 200);
        pdf.setFontSize(50);
        pdf.setFont("helvetica", "bold");
        pdf.saveGraphicsState();
        pdf.setGState(new pdf.GState({ opacity: 0.1 }));
        pdf.text("OFFICIAL COPY", centerX, centerY, { align: "center", angle: 45 });
        pdf.restoreGraphicsState();
        pdf.setTextColor(0, 0, 0);

        // Table data
        const tableData = monthlyLogs.map((log) => [
            // log.systemuniqueid || "-",
            log.contact_number || "-",
            log.name || "-",
            log.status || "-",
            log.report || "-",
            log.time_start || "-",
            log.time_connect || "-",
            log.time_end || "-",
            log.dtmf || "-",
            log.duration || "0",
        ]);

        autoTable(pdf,{
            startY: 65,
            head: [
                [
                    // "Unique ID",
                    "Contact Number", 
                    "Name",
                    "Status",
                    "Report",
                    "Start",
                    "Connect", 
                    "End",
                    "DTMF",
                    "Duration (s)",
                ],
            ],
            body: tableData,
            styles: { fontSize: 8, cellPadding: 3 },
            headStyles: { fillColor: [248, 249, 250], textColor: [80, 80, 80] },
            margin: { top: 40, bottom: 40 }, // Leave space for header and footer
            didDrawPage: function (data) {
                const doc = data.doc;
                const pageWidth = doc.internal.pageSize.getWidth();
                const pageHeight = doc.internal.pageSize.getHeight();

                addHeader(doc, pageWidth, pageHeight);
                addFooter(doc, pageWidth, pageHeight);

                doc.setFontSize(8);
                doc.setTextColor(100, 100, 100);
                doc.text(`Page ${data.pageNumber}`, pageWidth - 20, pageHeight - 10, { align: "right" });
            }
        });

        // Save PDF
        const pdfFileName = path.join(reportsDir, `Voice_Log_Report_Monthly_${endDate.format('YYYY-MM')}.pdf`);
        fs.writeFileSync(pdfFileName, Buffer.from(pdf.output("arraybuffer")));

        console.log("✅ Monthly PDF generated:", pdfFileName);

        // Construct public URL for the PDF
        const serverHost = 'http://172.16.32.125:5001';
        const pdfUrl = `${serverHost}/reports/Voice_Log_Report_Monthly_${endDate.format('YYYY-MM')}.pdf`;

        // Generate email HTML with download link using monthly template
        const emailDate = reportDate;
        const htmlContent = generateMonthlyEmailHtml(emailDate, pdfUrl);

        // Send email
        const transporter = nodemailer.createTransport({
            host: SMTP_HOST,
            port: SMTP_PORT,
            secure: false,
            tls: { rejectUnauthorized: false },
        });

        await transporter.sendMail({
            from: "kgvoicecallproxy@kgisledu.in",
            to: EMAIL_TO,
            subject: `Monthly Voice Call Proxy Report - ${reportDate}`,
            text: `Attached is the monthly voice call Proxy API Usage report for ${reportDate}.`,
            html: htmlContent,
            attachments: [
                {
                    filename: `Voice_Log_Report_Monthly_${endDate.format('YYYY-MM')}.pdf`,
                    path: pdfFileName,
                },
                {
                    filename: 'monthly.jpeg',
                    path: path.join(__dirname, 'assets', 'monthly.jpeg'),
                    cid: 'monthlycall'
                },
            ],
        });

        console.log("📧 Monthly email sent successfully to:", EMAIL_TO);
    } catch (err) {
        console.error("❌ Failed to generate or send monthly report:", err.message);
    }
};

// ✅ Run every day 
// cron.schedule("43 09 * * *", sendDailyVoiceLogReport);

// 🔁 Uncomment to test immediately
// sendDailyVoiceLogReport();

// Helper to convert day name to cron day number (0=Sunday, 1=Monday, ...)
const dayNameToCronDay = (dayName) => {
    const days = {
        Sunday: 0,
        Monday: 1,
        Tuesday: 2,
        Wednesday: 3,
        Thursday: 4,
        Friday: 5,
        Saturday: 6,
    };
    return days[dayName] ?? 0;
};

// Schedule jobs dynamically based on DB values
const scheduleJobs = async () => {
    try {
        const result = await pool.query("SELECT * FROM report_schedule ORDER BY id DESC LIMIT 1");
        if (result.rows.length === 0) {
            console.log("No schedule found in DB, skipping cron setup.");
            return;
        }
        const schedule = result.rows[0];

        // Cancel existing jobs if any
        Object.values(cronJobs).forEach((job) => {
            if (job) job.stop();
        });

        // Schedule daily report
        if (schedule.daily_time) {
            const [dailyHour, dailyMinute] = schedule.daily_time.split(":");
            const dailyCron = `${dailyMinute} ${dailyHour} * * *`;
            cronJobs.daily = cron.schedule(dailyCron, sendDailyVoiceLogReport);
            console.log(`Scheduled daily report at ${schedule.daily_time} with cron: ${dailyCron}`);
        }

        // Schedule weekly report
        if (schedule.weekly_time && schedule.weekly_day) {
            const [weeklyHour, weeklyMinute] = schedule.weekly_time.split(":");
            const weeklyDayNum = dayNameToCronDay(schedule.weekly_day);
            const weeklyCron = `${weeklyMinute} ${weeklyHour} * * ${weeklyDayNum}`;
            cronJobs.weekly = cron.schedule(weeklyCron, sendWeeklyVoiceLogReport);
            console.log(`Scheduled weekly report on ${schedule.weekly_day} at ${schedule.weekly_time} with cron: ${weeklyCron}`);
        }

        // Schedule monthly report
        if (schedule.monthly_time && schedule.monthly_date) {
            const [monthlyHour, monthlyMinute] = schedule.monthly_time.split(":");
            const monthlyDate = schedule.monthly_date;
            const monthlyCron = `${monthlyMinute} ${monthlyHour} ${monthlyDate} * *`;
            cronJobs.monthly = cron.schedule(monthlyCron, sendMonthlyVoiceLogReport);
            console.log(`Scheduled monthly report on day ${monthlyDate} at ${schedule.monthly_time} with cron: ${monthlyCron}`);
        }
    } catch (err) {
        console.error("Error scheduling jobs:", err);
    }
};

// Initialize scheduling on server start
scheduleJobs();

// Export sendDailyVoiceLogReport if needed elsewhere
module.exports = {
    sendDailyVoiceLogReport,
    sendWeeklyVoiceLogReport,
    sendMonthlyVoiceLogReport,
    scheduleJobs,
};
