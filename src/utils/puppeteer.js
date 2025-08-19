const puppeteer = require("puppeteer");
const logger = require("../config/logger");

let browser;

// Function to initialize the browser
const initializeBrowser = async () => {
  try {
    if (!browser) {
      browser = await puppeteer.launch({
        headless: true,
        protocolTimeout: 200000, // Increase protocol timeout to 60 seconds
        args: [
          "--disable-gpu",
          "--disable-features=IsolateOrigins",
          "--disable-site-isolation-trials",
          "--autoplay-policy=user-gesture-required",
          "--disable-background-networking",
          "--disable-background-timer-throttling",
          "--disable-backgrounding-occluded-windows",
          "--disable-breakpad",
          "--disable-client-side-phishing-detection",
          "--disable-component-update",
          "--disable-default-apps",
          "--disable-dev-shm-usage",
          "--disable-domain-reliability",
          "--disable-features=AudioServiceOutOfProcess",
          "--disable-hang-monitor",
          "--disable-ipc-flooding-protection",
          "--disable-notifications",
          "--disable-offer-store-unmasked-wallet-cards",
          "--disable-popup-blocking",
          "--disable-print-preview",
          "--disable-prompt-on-repost",
          "--disable-renderer-backgrounding",
          "--disable-audio-output",
          "--disable-setuid-sandbox",
          "--disable-speech-api",
          "--disable-sync",
          "--hide-scrollbars",
          "--ignore-gpu-blacklist",
          "--metrics-recording-only",
          "--no-default-browser-check",
          "--no-first-run",
          "--no-pings",
          "--no-sandbox",
          "--no-zygote",
          "--password-store=basic",
          "--use-gl=swiftshader",
          "--use-mock-keychain",
        ],
        ignoreDefaultArgs: ["--disable-extensions"],
        userDataDir: "./tmp",
      });

      // Set up browser error handling
      browser.on("disconnected", () => {
        logger.warn("Browser disconnected, will be reinitialized on next use");
        browser = null;
      });
    }
    return browser;
  } catch (error) {
    logger.error("Error initializing browser:", error);
    throw new Error("Failed to initialize browser");
  }
};

// Function to close the browser after all PDFs are generated
const closeBrowser = async () => {
  try {
    if (browser) {
      await browser.close();
      browser = null;
      logger.info("Browser closed successfully");
    }
  } catch (error) {
    logger.error("Error closing browser:", error);
    browser = null;
  }
};

// PDF generation function
const generatePDF = async (htmlContent, headerHtml, footerHtml) => {
  try {
    const browser = await initializeBrowser();
    const page = await browser.newPage();

    // Set content for the PDF with specific wait conditions
    await page.setContent(htmlContent, {
      waitUntil: ["networkidle0", "domcontentloaded"],
    });

    // Configure PDF options with specific settings for better rendering
    const pdfOptions = {
      format: "Letter",
      printBackground: true,
      margin: {
        top: "0px",
        bottom: "0px",
        left: "0px",
        right: "0px",
      },
    };

    // Only apply header and footer if both are provided
    if (headerHtml && footerHtml) {
      pdfOptions.displayHeaderFooter = true;
      pdfOptions.headerTemplate = `
        <div style="font-size: 10px; width: 100%; margin: 0; padding: 0;">
          ${headerHtml}
        </div>
      `;
      pdfOptions.footerTemplate = `
        <div style="font-size: 10px; width: 100%; margin: 0; padding: 0;">
          ${footerHtml}
        </div>
      `;
      pdfOptions.margin.top = "100px";
      pdfOptions.margin.bottom = "70px";
    }

    // Generate PDF
    logger.info("Generating PDF");
    const pdfBuffer = await page.pdf(pdfOptions);
    await page.close();

    // Validate PDF buffer
    if (!pdfBuffer || pdfBuffer.length === 0) {
      throw new Error("Generated PDF buffer is empty");
    }

    // The PDF buffer is generated successfully, no need for strict validation
    // as Puppeteer's page.pdf() method returns a valid PDF buffer
    logger.info("PDF generated successfully");
    return pdfBuffer;
  } catch (error) {
    logger.error(`Error generating PDF: ${error}`);
    console.error("PDF generation error:", error);
    throw new Error("PDF generation failed");
  }
};

module.exports = { initializeBrowser, closeBrowser, generatePDF };
