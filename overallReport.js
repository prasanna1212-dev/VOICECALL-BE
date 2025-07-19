// routes/reportOverall.js
const express = require("express");
const router = express.Router();
const fetch = require("node-fetch");
const { jsPDF } = require("jspdf");
require("jspdf-autotable");
const dayjs = require("dayjs");
const customParseFormat = require("dayjs/plugin/customParseFormat");
dayjs.extend(customParseFormat);
const fs = require("fs");
const path = require("path");

// Asset paths (adjust if needed)
const reportsDir = path.join(__dirname, 'reports');
if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir);
}

const kgnlogoPath = path.join(__dirname, "assets", "kgisledu.png");
const signaturePath = path.join(__dirname, "assets", "signature.jfif");

// Helper: Header
const addHeader = (pdf, pageWidth, pageHeight) => {
    const logoData = fs.readFileSync(kgnlogoPath).toString("base64");
    pdf.addImage(`data:image/png;base64,${logoData}`, "PNG", 10, 7, 50, 15);
    pdf.setFontSize(12);
    pdf.setTextColor(45, 54, 142);
    pdf.text("KGISL Trust", 125, 10);
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 0);
    pdf.text("No.365, KGISL Campus, Thudiyalur Road,", 125, 16);
    pdf.text("Saravanampatti, Coimbatore - 641035", 125, 22);
    pdf.text("Email: info@kgisl.com", 125, 28);
    pdf.text("Website: www.kgisl.com", 125, 34);
};

// Helper: Footer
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

// Main route
router.get("/proxy/voicebroadcast/report-overall", async (req, res) => {
    try {
        console.log("📞 Generating overall voice log report...");

        const response = await fetch("http://172.16.32.125:5001/api/proxy/voicebroadcast/logs");
        const logs = await response.json();

        if (!logs || logs.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "No voice logs available to generate report.",
            });
        }

        const pdf = new jsPDF("p", "mm", "a4");
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        // Title and watermark
        pdf.setFontSize(18);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor("#505458");
        pdf.setFontSize(16);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor("#505458");

        pdf.text("Cumulative Voice Call Log", pageWidth / 2, 50, { align: "center" });
        const customFormat = "DD-MMM-YYYY h:mm:ss A";

        const sortedLogs = logs
            .filter(log => log.time_start) // safety check
            .sort((a, b) =>
                dayjs(a.time_start, customFormat).toDate() - dayjs(b.time_start, customFormat).toDate()
            );

        const earliestDate = sortedLogs[0]?.time_start;
        const formattedStartDate = earliestDate
            ? dayjs(earliestDate, customFormat).format("MMMM D, YYYY")
            : "Unknown";

            pdf.setFontSize(12);
            pdf.setFont("helvetica", "normal");
            pdf.setTextColor("#6c757d");
            pdf.text(`Report up to ${dayjs().format("MMMM D, YYYY")}`, pageWidth / 2, 58, { align: "center" });


        pdf.setTextColor(200, 200, 200);
        pdf.setFontSize(50);
        pdf.setFont("helvetica", "bold");
        pdf.saveGraphicsState();
        pdf.setGState(new pdf.GState({ opacity: 0.1 }));
        pdf.text("OFFICIAL COPY", pageWidth / 2, pageHeight / 2 + 35, { align: "center", angle: 45 });
        pdf.restoreGraphicsState();
        pdf.setTextColor(0, 0, 0);

        // Table
        const tableData = logs.map((log) => [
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

        pdf.autoTable({
            startY: 65,
            head: [
                [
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
            margin: { top: 40, bottom: 40 },
            didDrawPage: function (data) {
                addHeader(pdf, pageWidth, pageHeight);
                addFooter(pdf, pageWidth, pageHeight);
                pdf.setFontSize(8);
                pdf.setTextColor(100, 100, 100);
                pdf.text(`Page ${data.pageNumber}`, pageWidth - 20, pageHeight - 10, { align: "right" });
            },
        });

        // Save file
        const fileName = `Voice_Log_Report_Overall_${dayjs().format("YYYY-MM-DD")}.pdf`;
        const pdfPath = path.join(reportsDir, fileName);
        fs.writeFileSync(pdfPath, Buffer.from(pdf.output("arraybuffer")));

        const serverHost = "http://172.16.32.125:5001";
        res.json({ status: "success", url: `${serverHost}/reports/${fileName}` });

    } catch (error) {
        console.error("❌ Error generating overall report:", error.message);
        res.status(500).json({
            status: "error",
            message: "Failed to generate overall report",
        });
    }
});

module.exports = router;
