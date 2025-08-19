const { generatePDF } = require("./puppeteer");
const fs = require("fs");
// Generate HTML content for guest report
const generateGuestReportHTML = (eventDetails, eventGuests, options = {}) => {
  const {
    includePhone = false,
    includeEmail = false,
    customColumns = [],
    language = "en",
    showTranslatedNames = true,
  } = options;

  // Calculate analytics
  const totalGuests = eventGuests.length;
  const confirmedGuests = eventGuests.filter(
    (guest) => guest.status === "CONFIRMED"
  ).length;
  const pendingGuests = eventGuests.filter(
    (guest) => guest.status === "PENDING"
  ).length;
  const declinedGuests = eventGuests.filter(
    (guest) => guest.status === "DECLINED"
  ).length;
  const totalExpectedMembers = eventGuests.reduce(
    (sum, guest) => sum + guest.expected_members,
    0
  );

  // Generate custom column headers
  const customColumnHeaders = customColumns
    .map((col) => `<th class="custom-column">${col}</th>`)
    .join("");

  // Generate custom column cells
  const customColumnCells = customColumns
    .map(() => '<td class="custom-cell"></td>')
    .join("");

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Guest Report - ${eventDetails.name}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #1a202c;
          background: #ffffff;
          font-size: 12px;
        }
        
        .page-container {
          max-width: 100%;
          margin: 0 auto;
          padding: 0px 30px;
          background: white;
        }
        
        /* Header Section */
        .header {
          text-align: center;
          margin-bottom: 25px;
          padding-bottom: 15px;
          border-bottom: 2px solid #3182ce;
        }
        
        .header h1 {
          font-size: 24px;
          font-weight: 700;
          color: #1a202c;
          margin-bottom: 6px;
          letter-spacing: -0.5px;
        }
        
        .header .subtitle {
          font-size: 14px;
          color: #4a5568;
          margin-bottom: 4px;
          font-weight: 500;
        }
        
        .header .meta {
          font-size: 11px;
          color: #718096;
          margin-bottom: 2px;
        }
        
        .header .event-info {
          display: flex;
          justify-content: center;
          gap: 25px;
          margin-top: 10px;
          flex-wrap: wrap;
        }
        
        .header .event-info span {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          color: #4a5568;
          background: #f7fafc;
          padding: 4px 8px;
          border-radius: 6px;
          border: 1px solid #e2e8f0;
        }
        
        /* Analytics Section */
        .analytics-section {
          margin-bottom: 25px;
        }
        
        .analytics-title {
          font-size: 16px;
          font-weight: 600;
          color: #1a202c;
          margin-bottom: 12px;
          text-align: center;
        }
        
        .analytics-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 10px;
          margin-bottom: 20px;
        }
        
        .analytics-card {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 14px 10px;
          border-radius: 8px;
          text-align: center;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          min-height: 70px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        
        .analytics-card.confirmed {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }
        
        .analytics-card.pending {
          background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
        }
        
        .analytics-card.declined {
          background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        }
        
        .analytics-card.expected {
          background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
        }
        
        .analytics-number {
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 6px;
          line-height: 1;
        }
        
        .analytics-label {
          font-size: 12px;
          opacity: 0.9;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          font-weight: 500;
        }
        
        /* Table Section */
        .table-section {
          margin-top: 30px;
        }
        
        .table-header {
          background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
          color: white;
          padding: 16px 20px;
          border-radius: 8px 8px 0 0;
        }
        
        .table-header h2 {
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 3px;
        }
        
        .table-header p {
          font-size: 11px;
          opacity: 0.8;
        }
        
        .table-container {
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          margin-bottom: 25px;
        }
        
        table {
          width: 100%;
          border-collapse: collapse;
          background: white;
          font-size: 10px;
        }
        
        th {
          background: #f7fafc;
          color: #2d3748;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          font-size: 9px;
          padding: 12px 8px;
          text-align: left;
          border-bottom: 2px solid #e2e8f0;
          white-space: nowrap;
        }
        
        td {
          padding: 10px 8px;
          border-bottom: 1px solid #f1f5f9;
          font-size: 10px;
          color: #2d3748;
          vertical-align: top;
        }
        
        tr:hover {
          background: #f8fafc;
        }
        
        /* Status Badges */
        .status-badge {
          padding: 3px 6px;
          border-radius: 8px;
          font-size: 8px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.3px;
          display: inline-block;
          min-width: 50px;
          text-align: center;
        }
        
        .status-confirmed {
          background: #dcfce7;
          color: #166534;
        }
        
        .status-pending {
          background: #fef3c7;
          color: #92400e;
        }
        
        .status-declined {
          background: #fee2e2;
          color: #991b1b;
        }
        
        /* Guest Information */
        .guest-name {
          font-weight: 600;
          color: #1a202c;
          font-size: 11px;
          margin-bottom: 1px;
          line-height: 1.2;
        }
        
        .translated-name {
          font-size: 9px;
          color: #718096;
          font-style: italic;
          margin-top: 1px;
          display: block;
          line-height: 1.1;
        }
        
        .contact-info {
          font-size: 9px;
          color: #4a5568;
          margin-top: 1px;
          line-height: 1.1;
        }
        
        .numbers {
          font-weight: 600;
          color: #059669;
          font-size: 11px;
          text-align: center;
        }
        
        .custom-column {
          background: #f7fafc;
          color: #2d3748;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          font-size: 9px;
          padding: 12px 8px;
          text-align: left;
          border-bottom: 2px solid #e2e8f0;
        }
        
        .custom-cell {
          padding: 10px 8px;
          border-bottom: 1px solid #f1f5f9;
          font-size: 9px;
          color: #2d3748;
          vertical-align: top;
        }
        
        /* Footer */
        .footer {
          margin-top: 30px;
          text-align: center;
          padding: 15px;
          border-top: 1px solid #e2e8f0;
          color: #718096;
          font-size: 10px;
        }
        
        .footer p {
          margin-bottom: 3px;
        }
        
        /* Page Break Optimization */
        .page-break {
          page-break-before: always;
        }
        
        /* Responsive adjustments for PDF */
        @media print {
          body {
            font-size: 11px;
          }
          
          .page-container {
            padding: 15px 20px;
          }
          
          .header h1 {
            font-size: 24px;
          }
          
          .analytics-grid {
            grid-template-columns: repeat(5, 1fr);
            gap: 10px;
          }
          
          .analytics-card {
            padding: 14px 10px;
            min-height: 70px;
          }
          
          .analytics-number {
            font-size: 22px;
          }
          
          .analytics-label {
            font-size: 9px;
          }
          
          table {
            font-size: 10px;
          }
          
          th, td {
            padding: 10px 8px;
            font-size: 10px;
          }
        }
      </style>
    </head>
    <body>
      <div class="page-container">
        <!-- Header -->
        <div class="header">
          <h1>${eventDetails.name || "Event Guest Report"}</h1>
          <div class="subtitle">${eventDetails.description || "Comprehensive Guest Management Report"}</div>
          <div class="meta">Report Generated: ${new Date().toLocaleDateString(
            "en-US",
            {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }
          )}</div>
          <div class="event-info">
            ${eventDetails.location ? `<span>📍 ${eventDetails.location}</span>` : ""}
            ${
              eventDetails.start_date
                ? `<span>📅 ${new Date(
                    eventDetails.start_date
                  ).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}</span>`
                : ""
            }
            ${eventDetails.type ? `<span>🏷️ ${eventDetails.type}</span>` : ""}
            <span>👥 ${totalGuests} Guests</span>
          </div>
        </div>

        <!-- Analytics Section -->
        <div class="analytics-section">
          <div class="analytics-title">Event Summary & Analytics</div>
          <div class="analytics-grid">
            <div class="analytics-card">
              <div class="analytics-number">${totalGuests}</div>
              <div class="analytics-label">Total Guests</div>
            </div>
            <div class="analytics-card confirmed">
              <div class="analytics-number">${confirmedGuests}</div>
              <div class="analytics-label">Confirmed</div>
            </div>
            <div class="analytics-card pending">
              <div class="analytics-number">${pendingGuests}</div>
              <div class="analytics-label">Pending</div>
            </div>
            <div class="analytics-card declined">
              <div class="analytics-number">${declinedGuests}</div>
              <div class="analytics-label">Declined</div>
            </div>
            <div class="analytics-card expected">
              <div class="analytics-number">${totalExpectedMembers}</div>
              <div class="analytics-label">Expected Members</div>
            </div>
          </div>
        </div>

        <!-- Guest Table Section -->
        <div class="table-section">
          <div class="table-container">
            <div class="table-header">
              <h2>Guest List & Details</h2>
              <p>${totalGuests} guests registered for this event</p>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th style="width: 35px;">#</th>
                  <th style="width: 200px;">Guest Name</th>
                  ${includePhone ? '<th style="width: 100px;">Phone</th>' : ""}
                  ${includeEmail ? '<th style="width: 180px;">Email</th>' : ""}
                  <th style="width: 70px;">Expected</th>
                  <th style="width: 70px;">Family</th>
                  <th style="width: 90px;">Status</th>
                  ${customColumnHeaders}
                </tr>
              </thead>
              <tbody>
                ${eventGuests
                  .map(
                    (eventGuest, index) => `
                  <tr>
                    <td class="numbers">${index + 1}</td>
                    <td>
                      <div class="guest-name">${eventGuest.guest.name || "Unnamed Guest"}</div>
                      ${
                        showTranslatedNames &&
                        eventGuest.guest.translated_name &&
                        language !== "en"
                          ? `<div class="translated-name">${eventGuest.guest.translated_name}</div>`
                          : ""
                      }
                    </td>
                    ${includePhone ? `<td class="contact-info">${eventGuest.guest.phone || "-"}</td>` : ""}
                    ${includeEmail ? `<td class="contact-info">${eventGuest.guest.email || "-"}</td>` : ""}
                    <td class="numbers">${eventGuest.expected_members}</td>
                    <td class="numbers">${eventGuest.guest.family_members}</td>
                    <td>
                      <span class="status-badge status-${eventGuest.status?.toLowerCase() || "pending"}">
                        ${eventGuest.status || "PENDING"}
                      </span>
                    </td>
                    ${customColumnCells}
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Footer -->
        <div class="footer">
          <p><strong>Report generated by Invity Event Management System</strong></p>
          <p>Language: ${language.toUpperCase()} | Total Records: ${totalGuests} | Page 1 of 1</p>
          <p>This report contains confidential guest information and should be handled with appropriate care.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return html;
};

// Generate PDF report for event guests
const generateGuestReportPDF = async (
  eventDetails,
  eventGuests,
  options = {}
) => {
  try {
    const htmlContent = generateGuestReportHTML(
      eventDetails,
      eventGuests,
      options
    );

    // Validate HTML content
    if (!htmlContent || htmlContent.length === 0) {
      throw new Error("Generated HTML content is empty");
    }

    // Generate header and footer HTML
    const headerHtml = `
      <div style="font-size: 11px; padding: 15px 20px; text-align: center; border-bottom: 1px solid #e5e7eb; background: #f8fafc; width: 100%; box-sizing: border-box; margin: 0;">
        <div style="display: flex; justify-content: space-between; align-items: center; width: 100%; max-width: none; margin: 0;">
          <div style="text-align: left; flex: 1; min-width: 0; margin-right: 10px;">
            <h3 style="margin: 0; color: #1e293b; font-size: 14px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${eventDetails.name || "Event"}</h3>
            <p style="margin: 2px 0 0 0; color: #64748b; font-size: 10px;">Guest Management Report</p>
          </div>
          <div style="text-align: center; flex: 1; min-width: 0; margin: 0 10px;">
            <p style="margin: 0; color: #374151; font-size: 10px; font-weight: 500;">INVITY</p>
            <p style="margin: 1px 0 0 0; color: #6b7280; font-size: 9px;">Event Management System</p>
          </div>
          <div style="text-align: right; flex: 1; min-width: 0; margin-left: 10px;">
            <p style="margin: 0; color: #374151; font-size: 9px;">Generated: ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
            <p style="margin: 1px 0 0 0; color: #6b7280; font-size: 9px;">Page <span class="pageNumber"></span></p>
          </div>
        </div>
      </div>
    `;

    const footerHtml = `
      <div style="text-align: center; color: #6b7280; padding: 10px 20px; border-top: 1px solid #e5e7eb; background: #f8fafc; width: 100%; box-sizing: border-box; margin: 0;">
        <p style="margin: 0; font-size: 9px;">This report contains confidential guest information | Invity Event Management System</p>
        <p style="margin: 2px 0 0 0; font-size: 8px;">Total Guests: ${eventGuests.length} | Language: ${options.language || "en"}</p>
      </div>
    `;
    // For debugging, write to a file in the same directory
    const debugPath = `${__dirname}/debug-content.html`;
    fs.writeFileSync(debugPath, htmlContent);

    const pdfBuffer = await generatePDF(htmlContent, headerHtml, footerHtml);

    console.log("PDF generated successfully. Buffer size:", pdfBuffer.length);
    return pdfBuffer;
  } catch (error) {
    console.error("Error in generateGuestReportPDF:", error);
    throw new Error(`Failed to generate guest report PDF: ${error.message}`);
  }
};

module.exports = { generateGuestReportHTML, generateGuestReportPDF };
