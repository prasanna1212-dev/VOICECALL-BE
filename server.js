const express = require("express");
const axios = require("axios");
const bodyParser = require("body-parser");
const cors = require("cors");
const dns = require("dns");
const pool = require('./db');
const app = express();
const PORT = 5001;
const { scheduleJobs } = require("./dailyMailReport");
const path = require('path');
const overallReportRoute = require("./overallReport");

app.use(cors());
app.use(express.json());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true })); // required at top
app.use('/reports', express.static(path.join(__dirname, 'reports')));
app.use('/api', overallReportRoute);

// const mongoose = require("mongoose");
// const  { VoiceLog, GatewayVoiceLog } = require("./models/VoiceLog");

// mongoose.connect("mongodb://172.30.6.13:27017/voicecalls", {
//   useNewUrlParser: true,
//   useUnifiedTopology: true,
// });

// ✅ Create table if not exists
const initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS gateway_voice_logs (
      systemuniqueid VARCHAR PRIMARY KEY,
      contact_number VARCHAR,
      status VARCHAR,
      report TEXT,
      time_start VARCHAR,
      time_connect VARCHAR,
      time_end VARCHAR,
      duration VARCHAR,
      currentRetryCount INTEGER,
      dtmf VARCHAR,
      ivrExecuteFlow TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
};
initDB();

const LIONSMS_USERNAME = "u24489";
const LIONSMS_TOKEN = "RHcByf";


app.get("/api/network-status", (req, res) => {
  dns.lookup("google.com", (err) => {
      if (err && err.code === "ENOTFOUND") {
          return res.status(503).json({ message: "Network connection lost" });
      }
      res.json({ message: "Network is up and running" });
  });
});

//MiddleWare-code for Voice Call Trigger
app.get("/api/proxy/voice-broadcast", async (req, res) => {
  const {
    announcementId,
    contactNumbers
  } = req.query;

  // Inject hidden/internal fields
  const callerId = "7447139553";
  const planId = "49275";

  if (!announcementId || !contactNumbers) {
    return res.status(400).json({
      status: "error",
      desc: "Missing required fields",
    });
  }

  const postData = new URLSearchParams();
  postData.append("username", LIONSMS_USERNAME);
  postData.append("token", LIONSMS_TOKEN);
  postData.append("plan_id", planId);
  postData.append("caller_id", callerId);
  postData.append("announcement_id", announcementId);
  postData.append("contact_numbers", contactNumbers);

  try {
    const response = await axios.post(
      "http://voicecall.lionsms.com/api/voice/voice_broadcast.php",
      postData.toString(),
      {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      }
    );

    res.json(response.data);
  } catch (error) {
    console.error("Proxy API Error:", error.message);
    res.status(500).json({
      status: "error",
      desc: "Internal proxying failed",
    });
  }
});

// ✅ Middle-ware code for fetching reports with PostgreSQL persistence
app.get("/api/proxy/voicebroadcast/report", async (req, res) => {
  console.log("Logs Arrived!!");

  const { systemuniqueid } = req.query;

  if (!systemuniqueid) {
    return res.status(400).json({
      status: "error",
      code: "001",
      desc: "contact system unique ID are required",
    });
  }

  const lionsmsURL = `http://voicecall.lionsms.com/api/voice/fetch_report.php?username=${LIONSMS_USERNAME}&token=${LIONSMS_TOKEN}&unique_ids=${encodeURIComponent(systemuniqueid)}`;

  try {
    const response = await axios.get(lionsmsURL);
    const lionsmsData = response.data;

    if (lionsmsData.status === "success") {
      const logEntry = lionsmsData.data?.[systemuniqueid]?.data;

      if (logEntry) {
        const values = [
          systemuniqueid,
          logEntry.contact_number || null,
          logEntry.status || null,
          logEntry.report || "",
          logEntry.time_start || null,
          logEntry.time_connect || null,
          logEntry.time_end || null,
          logEntry.duration || "0",
          logEntry.currentRetryCount || 0,
          logEntry.dtmf || "",
          logEntry.ivrExecuteFlow || "",
        ];

        const query = `
          INSERT INTO gateway_voice_logs (
            systemuniqueid, contact_number, status, report,
            time_start, time_connect, time_end,
            duration, currentRetryCount, dtmf, ivrExecuteFlow, created_at, updated_at
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, NOW(), NOW())
          ON CONFLICT (systemuniqueid) DO UPDATE SET
            contact_number = EXCLUDED.contact_number,
            status = EXCLUDED.status,
            report = EXCLUDED.report,
            time_start = EXCLUDED.time_start,
            time_connect = EXCLUDED.time_connect,
            time_end = EXCLUDED.time_end,
            duration = EXCLUDED.duration,
            currentRetryCount = EXCLUDED.currentRetryCount,
            dtmf = EXCLUDED.dtmf,
            ivrExecuteFlow = EXCLUDED.ivrExecuteFlow,
            updated_at = NOW();
        `;

        await pool.query(query, values);
      }
    }

    const { rows } = await pool.query(
      "SELECT * FROM gateway_voice_logs WHERE systemuniqueid = $1",
      [systemuniqueid]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: "error",
        desc: "Report not available yet in DB",
      });
    }

    return res.json({
      status: "success",
      systemuniqueid,
      report: rows[0],
    });
  } catch (err) {
    console.error("Error fetching or saving report:", err.message);
    res.status(500).json({
      status: "error",
      code: "500",
      desc: "Failed to fetch and store report",
    });
  }
});

// ✅ Fetch all logs (with optional systemuniqueid)
app.get("/api/proxy/voicebroadcast/logs", async (req, res) => {
  try {
    const { systemuniqueid } = req.query;
    let query = "SELECT * FROM gateway_voice_logs";
    const values = [];

    if (systemuniqueid) {
      query += " WHERE systemuniqueid = $1";
      values.push(systemuniqueid);
    }

    query += " ORDER BY created_at DESC";
    const { rows } = await pool.query(query, values);

    // Fetch all student data
    const studentRes = await axios.get("http://172.50.8.76:5000/VMS/student_data");
    const students = studentRes.data; // this is an array

    const normalize = (num) => num?.replace(/\D/g, "");

    const enrichedRows = await Promise.all(
      rows.map(async (log) => {
        const logNumber = normalize(log.contact_number);

        const matchingStudent = students.find(
          (student) => normalize(student.mobile_phone) === logNumber
        );

        if (matchingStudent) {
          const name = matchingStudent.name || matchingStudent.first_name || "-";

          // Update DB
          await pool.query(
            "UPDATE gateway_voice_logs SET name = $1 WHERE systemuniqueid = $2",
            [name, log.systemuniqueid]
          );

          return { ...log, name };
        }

        // If no match found, set name to "-"
        return { ...log, name: "-" };
      })
    );

    res.status(200).json(enrichedRows);
  } catch (error) {
    console.error("Error fetching voice logs:", error);
    res.status(500).json({ message: "Server error while fetching logs" });
  }
});


app.get("/api/report", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT daily_time, weekly_day, weekly_time, monthly_date, monthly_time FROM report_schedule ORDER BY id DESC LIMIT 1"
    );
    if (result.rows.length === 0) {
      return res.json({
        dailyTime: null,
        weeklyDay: "Monday",
        weeklyTime: null,
        monthlyDate: 1,
        monthlyTime: null,
      });
    }
    const row = result.rows[0];
    res.json({
      dailyTime: row.daily_time,
      weeklyDay: row.weekly_day,
      weeklyTime: row.weekly_time,
      monthlyDate: row.monthly_date,
      monthlyTime: row.monthly_time,
    });
  } catch (err) {
    console.error("Error fetching report schedule", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST save schedule
app.post("/api/report-schedule", async (req, res) => {
  const { dailyTime, weeklyDay, weeklyTime, monthlyDate, monthlyTime } = req.body;

  if (
    !dailyTime ||
    !weeklyDay ||
    !weeklyTime ||
    !monthlyDate ||
    !monthlyTime
  ) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    await pool.query(
      `INSERT INTO report_schedule (daily_time, weekly_day, weekly_time, monthly_date, monthly_time, updated_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)`,
      [dailyTime, weeklyDay, weeklyTime, monthlyDate, monthlyTime]
    );

    // Reschedule cron jobs with new times
    await scheduleJobs();

    res.json({ message: "Schedule saved successfully" });
  } catch (err) {
    console.error("Error saving report schedule", err);
    res.status(500).json({ error: "Internal server error" });
  }
});



app.listen(PORT, () => console.log(`Server running on port 172.16.32.125:${PORT}`));
