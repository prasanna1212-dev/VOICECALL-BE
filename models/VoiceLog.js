const mongoose = require("mongoose");

const VoiceLogSchema = new mongoose.Schema({
    uniqueId: String,
    contact_number: String,
    status: String,
    report: String,
    duration: String, // e.g., "3"
    dtmf: String, // e.g., "3"
    currentRetryCount: Number,
    ivrExecuteFlow: String, // e.g., "#1"
    time_start: String,
    time_connect: String,
    time_end: String,
    createdAt: { type: Date, default: Date.now },
  });

  const gatewayVoiceLogSchema = new mongoose.Schema({
    systemuniqueid: { type: String, required: true, unique: true },
    contact_number: String,
    status: String,
    report: String,
    time_start: String,
    time_connect: String,
    time_end: String,
    duration: String,
    currentRetryCount: Number,
    dtmf: String,
    ivrExecuteFlow: String,
  }, { timestamps: true });


  const VoiceLog = mongoose.model("VoiceLog", VoiceLogSchema);
const GatewayVoiceLog = mongoose.model("GatewayVoiceLog", gatewayVoiceLogSchema);

module.exports = {
  VoiceLog,
  GatewayVoiceLog
};

  
// module.exports = mongoose.model("VoiceLog", VoiceLogSchema);

// module.exports = mongoose.model("GatewayVoiceLog", gatewayVoiceLogSchema);