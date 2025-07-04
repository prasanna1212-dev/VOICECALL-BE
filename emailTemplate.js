
const generateEmailHtml = (reportDate, pdfFilePath) => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Daily Proxy Call Report</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 0; color: #374151;">
  <div style="max-width: 600px; margin: 40px auto; background: white; border-radius: 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); overflow: hidden;">
    <div style="background-color: #14b8a6; padding: 40px 0 32px; text-align: center; color: #f0f9ff; position: relative;">
      <div style="font-size: 40px; user-select: none;">KGISL</div>
      <h2 style="margin: 0 0 8px; font-weight: 700; font-size: 24px; letter-spacing: 0.02em;">Daily Proxy Call Report</h2>
      <p style="font-size: 14px; color: #0f172a; margin: 0; font-weight: 500;">${reportDate}</p>
    </div>
    <!-- image -->
    <div style="padding: 20px 40px 0; text-align: center;">
      <img src="cid:dailycall" alt="Proxy daily call"
           style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);" />
    </div>
    <div style="padding: 32px 40px; text-align: center;">
      <h3 style="font-weight: 600; font-size: 20px; margin-bottom: 16px; color: #1e293b;">Your Daily Proxy Call Report is Ready</h3>
      <p style="font-size: 16px; line-height: 1.5; color: #4b5563; margin: 0 0 32px;">
        Please find your daily proxy call report for <strong>${reportDate}</strong>. This report contains the summary of proxy call activities and key metrics.
      </p>
      <a href="${pdfFilePath}" download style="background-color: #14b8a6; color: white; text-decoration: none; font-weight: 600; font-size: 16px; padding: 14px 48px; border-radius: 12px; display: inline-block; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.4); user-select: none;">
        View Full Report
      </a>
      <div style="margin-top: 12px; font-size: 14px; color: #6b7280; display: flex; justify-content: center; align-items: center; gap: 8px; user-select: none;">
        📄 PDF format
      </div>
      <div style="margin-top: 32px; font-size: 12px; color: #9ca3af; font-style: italic; user-select: none;">
        This is an auto-generated mail from KG voice call proxy. Please do not reply.
      </div>
    </div>
  </div>
</body>
</html>
`;
};


const generateWeeklyEmailHtml = (reportDate, pdfFilePath) => `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Weekly Proxy Call Report</title></head>
<body style="font-family: Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 0; color: #374151;">
  <div style="max-width: 600px; margin: 40px auto; background: white; border-radius: 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); overflow: hidden;">
    <div style="background-color: #1e40af; padding: 40px 0 32px; text-align: center; color: #f0f9ff;">
      <div style="font-size: 40px; user-select: none;">KGISL</div>
      <h2 style="margin: 0 0 8px; font-weight: 700; font-size: 24px;">Weekly Proxy Call Report</h2>
      <p style="font-size: 14px; margin: 0; font-weight: 500;">${reportDate}</p>
    </div>
    <!-- image -->
    <div style="padding: 20px 40px 0; text-align: center;">
      <img src="cid:weeklycall" alt="Proxy weekly call"
           style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);" />
    </div>
    <div style="padding: 32px 40px; text-align: center;">
      <h3 style="font-weight: 600; font-size: 20px; margin-bottom: 16px; color: #1e293b;">Your Weekly Proxy Call Report is Ready</h3>
      <p style="font-size: 16px; line-height: 1.5; color: #4b5563; margin: 0 0 32px;">
        Please find your weekly proxy call report for <strong>${reportDate}</strong>. This report contains the summary of proxy call activities and key metrics for the week.
      </p>
      <a href="${pdfFilePath}" download style="background-color: #1e40af; color: white; text-decoration: none; font-weight: 600; font-size: 16px; padding: 14px 48px; border-radius: 12px; display: inline-block; box-shadow: 0 4px 12px rgba(30, 64, 175, 0.4); user-select: none;">
        View Full Report
      </a>
      <div style="margin-top: 12px; font-size: 14px; color: #6b7280; user-select: none;">
        📄 PDF format
      </div>
      <div style="margin-top: 32px; font-size: 12px; color: #9ca3af; font-style: italic; user-select: none;">
        This is an auto-generated mail from KG voice call proxy. Please do not reply.
      </div>
    </div>
  </div>
</body>
</html>
`;

const generateMonthlyEmailHtml = (reportDate, pdfFilePath) => `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Monthly Proxy Call Report</title></head>
<body style="font-family: Arial, sans-serif; background-color: white; margin: 0; padding: 0; color: #374151;">
  <div style="max-width: 600px; margin: 40px auto; background: white; border-radius: 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); overflow: hidden;">
    <div style="background-color: #0C616E; padding: 40px 0 32px; text-align: center; color: #f0f9ff;">
      <div style="font-size: 40px; user-select: none;">KGISL</div>
      <h2 style="margin: 0 0 8px; font-weight: 700; font-size: 24px;">Monthly Proxy Call Report</h2>
      <p style="font-size: 14px; margin: 0; font-weight: 500;">${reportDate}</p>
    </div>
       <!-- image here -->
    <div style="padding: 20px 40px 0; text-align: center;">
      <img src="cid:monthlycall" alt="Proxy weekly call"
           style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);" />
    </div>
    <div style="padding: 32px 40px; text-align: center;">
      <h3 style="font-weight: 600; font-size: 20px; margin-bottom: 16px; color: #1e293b;">Your Monthly Proxy Call Report is Ready</h3>
      <p style="font-size: 16px; line-height: 1.5; color: #0C616E; margin: 0 0 32px;">
        Please find your monthly proxy call report for <strong>${reportDate}</strong>. This report contains the summary of proxy call activities and key metrics for the month.
      </p>
      <a href="${pdfFilePath}" download style="background-color: #0C616E; color: white; text-decoration: none; font-weight: 600; font-size: 16px; padding: 14px 48px; border-radius: 12px; display: inline-block; box-shadow: 0 4px 12px rgba(12, 74, 110, 0.4); user-select: none;">
        View Full Report
      </a>
      <div style="margin-top: 12px; font-size: 14px; color: #6b7280; user-select: none;">
        📄 PDF format
      </div>
      <div style="margin-top: 32px; font-size: 12px; color: #9ca3af; font-style: italic; user-select: none;">
        This is an auto-generated mail from KG voice call proxy. Please do not reply.
      </div>
    </div>
  </div>
</body>
</html>
`;

const generateNoCallsEmailHtml = (reportDate, reportType = 'Daily', imageCid = 'dailycall') => {
    return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${reportType} Proxy Call Report</title>
  </head>
  <body style="font-family: Arial, sans-serif; background-color: #f3f4f6; margin: 0; padding: 0; color: #374151;">
    <div style="max-width: 600px; margin: 40px auto; background: white; border-radius: 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); overflow: hidden;">
      <div style="background-color: #14b8a6; padding: 40px 0 32px; text-align: center; color: #f0f9ff; position: relative;">
        <div style="font-size: 40px; user-select: none;">KGISL</div>
        <h2 style="margin: 0 0 8px; font-weight: 700; font-size: 24px; letter-spacing: 0.02em;">${reportType} Proxy Call Report</h2>
        <p style="font-size: 14px; color: #0f172a; margin: 0; font-weight: 500;">${reportDate}</p>
      </div>
      <!-- image -->
      <div style="padding: 20px 40px 0; text-align: center;">
        <img src="cid:${imageCid}" alt="Proxy ${reportType.toLowerCase()} call"
             style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);" />
      </div>
      <div style="padding: 32px 40px; text-align: center;">
        <h3 style="font-weight: 600; font-size: 20px; margin-bottom: 16px; color: #1e293b;">No Report Generated</h3>
        <p style="font-size: 16px; line-height: 1.5; color: #4b5563; margin: 0 0 32px;">
          No voice calls were made for <strong>${reportDate}</strong>. There is no activity to report at this time.
        </p>
        <div style="background-color: #f3f4f6; color: #6b7280; text-decoration: none; font-weight: 600; font-size: 16px; padding: 14px 48px; border-radius: 12px; display: inline-block; border: 2px dashed #d1d5db;">
          📵 No Calls ${reportType === 'Daily' ? 'Today' : reportType === 'Weekly' ? 'This Week' : 'This Month'}
        </div>
        <div style="margin-top: 32px; font-size: 12px; color: #9ca3af; font-style: italic; user-select: none;">
          This is an auto-generated mail from KG voice call proxy. Please do not reply.
        </div>
      </div>
    </div>
  </body>
  </html>
  `;
  };
  

module.exports = { generateEmailHtml, generateWeeklyEmailHtml, generateMonthlyEmailHtml, generateNoCallsEmailHtml};