const express = require("express");
const axios = require("axios");
const bodyParser = require("body-parser");
const cors = require("cors");
const dns = require("dns");
const pool = require('./db');
const app = express();
const PORT = 5001;

app.use(cors());
app.use(express.json());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true })); // required at top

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

//Upload Audio
// app.post("/upload-announcement", async (req, res) => {
//   const { announcement_path } = req.body;

//   if (
//     !announcement_path ||
//     (!announcement_path.endsWith(".mp3") && !announcement_path.endsWith(".wav"))
//   ) {
//     return res.status(400).json({
//       status: "error",
//       code: "007",
//       desc: "Invalid or missing announcement_path (must be .mp3 or .wav)",
//     });
//   }

//   try {
//     const lionsmsResponse = await axios.post(
//       "http://voicecall.lionsms.com/api/voice/upload_announcement.php",
//       null,
//       {
//         params: {
//           username: LIONSMS_USERNAME,
//           token: LIONSMS_TOKEN,
//           announcement_path,
//         },
//       }
//     );

//     return res.json(lionsmsResponse.data);
//   } catch (err) {
//     console.error("Upload announcement error:", err.message);
//     return res.status(500).json({
//       status: "error",
//       desc: "Failed to upload announcement",
//     });
//   }
// });

// app.post("/api/voicecall", async (req, res) => {
//   const { contact_number } = req.body;

//   if (!contact_number) {
//     return res.status(400).json({
//       status: "error",
//       code: "001",
//       desc: "Phone number is required",
//     });
//   }

//   const postData = new URLSearchParams();
//   postData.append("username", "u24441");
//   postData.append("token", "yAueB7");
//   postData.append("announcement_id", "686026");
//   postData.append("plan_id", 49176);
//   postData.append("caller_id", "1234");
//   postData.append("contact_numbers", contact_number.trim());

//   try {
//     const response = await axios.post(
//       "http://voicecall.lionsms.com/api/voice/voice_broadcast.php",
//       postData.toString(),
//       { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
//     );

//     const data = response.data;
//     const uniqueId = data.data?.[0]?.unique_id;

//     // Respond to frontend immediately
//     res.json(data);

//     // Begin delayed polling to get final report
//     if (data.status === "success" && uniqueId) {
//       const maxRetries = 5;
//       let attempts = 0;
//       const pollInterval = 5000; // 5s

//       const poll = setInterval(async () => {
//         try {
//           const pollRes = await axios.get(
//             "http://172.30.6.12:5008/api/voicecall/report",
//             {
//               params: { unique_ids: uniqueId },
//             }
//           );

//           const report = pollRes.data?.data?.[uniqueId]?.data;
//           const finalStatus = report?.report;

//           // When report is available and finalized
//           if (finalStatus && finalStatus !== "Dialed" && finalStatus !== "-") {
//             clearInterval(poll);
         
//             const exists = await VoiceLog.findOne({ uniqueId });
//             console.log("exist data ---> ", exists);
           
//             if (!exists) {
//               // Create new record if it doesn't exist
//               await VoiceLog.create({
//                 uniqueId,
//                 contact_number: report.contact_number,
//                 status: report.status,
//                 report: report.report || "",
//                 time_start: report.time_start,
//                 time_connect: report.time_connect,
//                 time_end: report.time_end,
//                 duration: report.duration || 0,
//                 currentRetryCount: report.currentRetryCount || 0,
//               });
//               console.log("✅ Final report stored for", uniqueId);
//             } else if (exists.report !== report.report) {
//               // Update existing record if status has changed
//               await VoiceLog.updateOne(
//                 { uniqueId },
//                 {
//                   $set: {
//                     contact_number: report.contact_number,
//                     status: report.status,
//                     report: report.report || "",
//                     time_start: report.time_start,
//                     time_connect: report.time_connect,
//                     time_end: report.time_end,
//                     duration: report.duration || 0,
//                     currentRetryCount: report.currentRetryCount || 0,
//                   }
//                 }
//               );
//               console.log("🔄 Final report updated for", uniqueId, "- Status changed from", exists.status, "to", report.status);
//             } else {
//               console.log("⏭️ No update needed for", uniqueId, "- Status unchanged:", report.status);
//             }
           
//             // Always clear the interval when we have a final status, regardless of whether we created/updated a record
//             clearInterval(poll);
//           } else {
//             attempts++;
//             if (attempts >= maxRetries) {
//               clearInterval(poll);
//               console.warn(`⚠️ Max retries reached for ${uniqueId}`);
//             }
//           }
//         } catch (err) {
//           clearInterval(poll);
//           console.error("Polling failed:", err.message);
//         }
//       }, pollInterval);
//     }
//   } catch (err) {
//     console.error("Voice API Error:", err.message);
//     res.status(500).json({
//       status: "error",
//       code: "500",
//       desc: "Failed to trigger voice call",
//     });
//   }
// });

// ✅ New GET API to fetch and store call report
// app.get("/api/voicecall/report", async (req, res) => {
//   console.log("2");

//   const { unique_ids } = req.query;
//   console.log("Unique id is--->>>", unique_ids);

//   if (!unique_ids) {
//     return res.status(400).json({
//       status: "error",
//       code: "001",
//       desc: "Unique ID(s) required in query params",
//     });
//   }

//   // ✅ Safely encode the unique_ids before appending to URL
//   // const encodedIds = encodeURIComponent(unique_ids);
//   const apiURL = `http://voicecall.lionsms.com/api/voice/fetch_report.php?username=u24441&token=yAueB7&unique_ids=${unique_ids}`;
//   console.log("Fetching report from:", apiURL);

//   try {
//     const response = await axios.get(apiURL);
//     const result = response.data;

//     console.log("report response", response);
//     console.log("report result", result);

//     if (result.status === "success") {
//       for (const [uniqueId, log] of Object.entries(result.data)) {
//         if (log.status === "success" && log.data) {
//           const entry = log.data;
     
//           const existing = await VoiceLog.findOne({ uniqueId });
     
//           if (!existing) {
//             // 🔹 Create new log if not exists
//             await VoiceLog.create({
//               uniqueId,
//               contact_number: entry.contact_number,
//               status: entry.status,
//               report: entry.report || "",
//               time_start: entry.time_start,
//               time_connect: entry.time_connect,
//               time_end: entry.time_end,
//               duration: entry.duration || 0,
//               currentRetryCount: entry.currentRetryCount || 0,
//             });
//             console.log(`🆕 Created new log for ${uniqueId}`);
//           } else if (existing.report !== entry.report) {
//             // 🔹 Update only if status changed
//             await VoiceLog.updateOne(
//               { uniqueId },
//               {
//                 $set: {
//                   contact_number: entry.contact_number,
//                   status: entry.status,
//                   report: entry.report || "",
//                   time_start: entry.time_start,
//                   time_connect: entry.time_connect,
//                   time_end: entry.time_end,
//                   duration: entry.duration || 0,
//                   currentRetryCount: entry.currentRetryCount || 0,
//                 },
//               }
//             );
//             console.log(`🔁 Updated log for ${uniqueId} (status changed)`);
//           } else {
//             // 🔹 Skip if status is the same
//             console.log(`⏭️ No change for ${uniqueId} (same status: ${entry.status})`);
//           }
//         }
//       }
     
//     }

//     res.json(result);
//   } catch (err) {
//     console.error("Report fetch error:", err.message);
//     res.status(500).json({
//       status: "error",
//       code: "500",
//       desc: "Failed to fetch and store report",
//     });
//   }
// });

// Logs retrieval
// app.get("/api/voicecall/logs", async (req, res) => {
//   try {
//     const logs = await VoiceLog.find().sort({ createdAt: -1 });
//     res.json({ status: "success", data: logs });
//   } catch (error) {
//     console.error("Log fetch error:", error.message);
//     res.status(500).json({ status: "error", desc: "Unable to fetch logs" });
//   }
// });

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
    res.status(200).json(rows);
  } catch (error) {
    console.error("Error fetching voice logs:", error);
    res.status(500).json({ message: "Server error while fetching logs" });
  }
});

//MiddleWare-code for voicecall trigger call report
// app.get("/api/proxy/voicebroadcast/report", async (req, res) => {
//   console.log("Logs Arrived!!");
  
//   const { systemuniqueid } = req.query;
 
//   if (!systemuniqueid) {
//     return res.status(400).json({
//       status: "error",
//       code: "001",
//       desc: "contact system unique ID are required",
//     });
//   }
 
//   const lionsmsURL = `http://voicecall.lionsms.com/api/voice/fetch_report.php?username=u24489&token=RHcByf&unique_ids=${encodeURIComponent(systemuniqueid)}`;
 
//   try {
//     // STEP 1: Fetch from Lionsms
//     const response = await axios.get(lionsmsURL);
//     const lionsmsData = response.data;

    
 
//     // STEP 2: Parse and Save to DB
//     if (lionsmsData.status === "success") {
//       const logEntry = lionsmsData.data?.[systemuniqueid]?.data;
 
//       if (logEntry) {
//         // Save or update the entry in DB
//         await GatewayVoiceLog.findOneAndUpdate(
//           { systemuniqueid },
//           {
//             systemuniqueid,
//             contact_number: logEntry.contact_number,
//             status: logEntry.status,
//             report: logEntry.report || "",
//             time_start: logEntry.time_start,
//             time_connect: logEntry.time_connect,
//             time_end: logEntry.time_end,
//             duration: logEntry.duration || "0",
//             currentRetryCount: logEntry.currentRetryCount || 0,
//             dtmf: logEntry.dtmf || "",
//             ivrExecuteFlow: logEntry.ivrExecuteFlow || "",
//           },
//           { upsert: true, new: true }
//         );
//       }
//     }
 
//     // STEP 3: Fetch saved entry from DB and send to Level 3
//     const savedReport = await GatewayVoiceLog.findOne({ systemuniqueid });
 
//     if (!savedReport) {
//       return res.status(404).json({
//         status: "error",
//         desc: "Report not available yet in DB",
//       });
//     }
 
//     return res.json({
//       status: "success",
//       systemuniqueid,
//       report: savedReport,
//     });
//   } catch (err) {
//     console.error("Error fetching or saving report:", err.message);
//     res.status(500).json({
//       status: "error",
//       code: "500",
//       desc: "Failed to fetch and store report",
//     });
//   }
// });

 
 // GET all voice logs
// app.get('/api/proxy/voicebroadcast/logs', async (req, res) => {
//   try {
//     const { systemuniqueid } = req.query;

//     let query = {};
//     if (systemuniqueid) {
//       query.systemuniqueid = systemuniqueid;
//     }

//     const logs = await GatewayVoiceLog.find(query).sort({ createdAt: -1 });
//     res.status(200).json(logs);
//   } catch (error) {
//     console.error('Error fetching voice logs:', error);
//     res.status(500).json({ message: 'Server error while fetching logs' });
//   }
// });


app.listen(PORT, () => console.log(`Server running on port 172.16.32.125:${PORT}`));
