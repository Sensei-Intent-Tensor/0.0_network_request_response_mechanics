/**
 * Network Tensor Examples
 * 
 * Example implementations showing how to use the Network Tensor system
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

// ═══════════════════════════════════════════════════════════════
// EXAMPLE 1: Basic Web Scraping for Title Extraction
// ═══════════════════════════════════════════════════════════════

/**
 * Extracts page titles from URLs in column A, writes to column B
 */
function exampleTitleScraper() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Enrich");
  var urls = sheet.getRange("A2:A").getValues().flat().filter(function(u) { return u; });
  
  // Use scraping-optimized config
  var config = getScrapingConfig([
    { name: "title", pattern: "<title[^>]*>([^<]+)</title>", flags: "i" }
  ]);
  
  var executor = new NetworkTensorExecutor(config);
  var results = [];
  
  urls.forEach(function(url, index) {
    var result = executor.execute({ url: url });
    var title = result.success && result.data && result.data.title 
      ? result.data.title 
      : "Failed";
    results.push([title]);
    Logger.log("Row " + (index + 2) + ": " + title);
  });
  
  // Write results
  if (results.length > 0) {
    sheet.getRange(2, 2, results.length, 1).setValues(results);
  }
  
  Logger.log("Complete. Metrics: " + JSON.stringify(executor.getMetrics()));
}


// ═══════════════════════════════════════════════════════════════
// EXAMPLE 2: API Data Fetching
// ═══════════════════════════════════════════════════════════════

/**
 * Fetches user data from a REST API
 */
function exampleApiFetcher() {
  var config = getApiConfig("https://jsonplaceholder.typicode.com", "");
  config.requestTensor.resource.dynamicEndpoint = true;
  config.requestTensor.resource.endpointTemplate = "{{baseUrl}}/users/{{userId}}";
  
  var executor = new NetworkTensorExecutor(config);
  
  // Fetch users 1-5
  for (var i = 1; i <= 5; i++) {
    var result = executor.execute({
      baseUrl: "https://jsonplaceholder.typicode.com",
      userId: i
    });
    
    if (result.success) {
      Logger.log("User " + i + ": " + result.data.name + " (" + result.data.email + ")");
    } else {
      Logger.log("User " + i + ": Failed - " + result.error.message);
    }
  }
  
  Logger.log("API Fetch Complete. Metrics: " + JSON.stringify(executor.getMetrics()));
}


// ═══════════════════════════════════════════════════════════════
// EXAMPLE 3: Batch Processing with Rate Limiting
// ═══════════════════════════════════════════════════════════════

/**
 * Process many URLs with automatic throttling
 */
function exampleBatchProcessor() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Enrich");
  var data = sheet.getRange("A2:A100").getValues();
  
  var urls = data.map(function(row) { 
    return row[0]; 
  }).filter(function(url) { 
    return url !== ""; 
  });
  
  Logger.log("Processing " + urls.length + " URLs");
  
  // Configure for batch processing
  var config = getScrapingConfig();
  config.transportTensor.throttle.enabled = true;
  config.transportTensor.throttle.requestsPerSecond = 2; // Slow down for rate limiting
  config.transportTensor.batch.delayBetweenBatches = 500;
  
  var inputDataArray = urls.map(function(url) {
    return { url: url };
  });
  
  var results = executeBatch(inputDataArray, config);
  
  // Write results
  var outputData = results.map(function(result) {
    if (result.success && result.data && result.data.title) {
      return [result.data.title];
    }
    return ["Error: " + (result.error ? result.error.message : "Unknown")];
  });
  
  sheet.getRange(2, 2, outputData.length, 1).setValues(outputData);
  Logger.log("Batch processing complete");
}


// ═══════════════════════════════════════════════════════════════
// EXAMPLE 4: Custom RegEx Patterns for Multiple Fields
// ═══════════════════════════════════════════════════════════════

/**
 * Extract multiple data points from web pages
 */
function exampleMultiFieldExtractor() {
  var config = getScrapingConfig([
    { name: "title", pattern: "<title[^>]*>([^<]+)</title>", flags: "i" },
    { name: "h1", pattern: "<h1[^>]*>([^<]+)</h1>", flags: "i" },
    { name: "description", pattern: '<meta[^>]+name=["\']description["\'][^>]+content=["\']([^"\']+)["\']', flags: "i" },
    { name: "ogSiteName", pattern: '<meta[^>]+property=["\']og:site_name["\'][^>]+content=["\']([^"\']+)["\']', flags: "i" }
  ]);
  
  // Custom field mappings
  config.transformTensor.mapper.fieldMappings = [
    { source: "title", target: "pageTitle", transform: "trim" },
    { source: "h1", target: "heading", transform: "trim" },
    { source: "description", target: "metaDescription", transform: "trim" },
    { source: "ogSiteName", target: "siteName", transform: "trim" }
  ];
  
  config.transformTensor.mapper.defaultValues = {
    pageTitle: "N/A",
    heading: "N/A",
    metaDescription: "N/A",
    siteName: "N/A"
  };
  
  var executor = new NetworkTensorExecutor(config);
  var result = executor.execute({ url: "https://example.com" });
  
  if (result.success) {
    Logger.log("Title: " + result.data.pageTitle);
    Logger.log("H1: " + result.data.heading);
    Logger.log("Description: " + result.data.metaDescription);
    Logger.log("Site Name: " + result.data.siteName);
  }
}


// ═══════════════════════════════════════════════════════════════
// EXAMPLE 5: Error Handling and Recovery
// ═══════════════════════════════════════════════════════════════

/**
 * Demonstrates error handling with fallback values
 */
function exampleErrorHandling() {
  var config = getNetworkTensorConfig();
  
  // Configure aggressive retry for network errors
  config.errorTensor.recovery.network = {
    strategy: "retry",
    maxAttempts: 5,
    backoffMultiplier: 2
  };
  
  // Use default values on validation failure
  config.errorTensor.recovery.validation = {
    strategy: "useDefault",
    defaultValue: "{{configDefault}}"
  };
  
  config.transformTensor.mapper.defaultValues = {
    title: "Page Not Found",
    status: "error"
  };
  
  var executor = new NetworkTensorExecutor(config);
  
  // Try a known bad URL
  var result = executor.execute({ url: "https://this-domain-does-not-exist-12345.com" });
  
  Logger.log("Success: " + result.success);
  Logger.log("Data: " + JSON.stringify(result.data));
  Logger.log("Recovered: " + (result.metrics && result.metrics.recovered));
}


// ═══════════════════════════════════════════════════════════════
// EXAMPLE 6: Sheet-Integrated Enrichment Workflow
// ═══════════════════════════════════════════════════════════════

/**
 * Complete enrichment workflow with Google Sheets integration
 * Reads URLs from column A, writes company names to column B
 */
function exampleEnrichmentWorkflow() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Enrich");
  
  // Get URLs and existing results
  var lastRow = sheet.getLastRow();
  var urls = sheet.getRange("A2:A" + lastRow).getValues();
  var existingResults = sheet.getRange("B2:B" + lastRow).getValues();
  
  var config = getScrapingConfig([
    { name: "title", pattern: "<title[^>]*>([^<]+)</title>", flags: "i" },
    { name: "ogSiteName", pattern: '<meta[^>]+property=["\']og:site_name["\'][^>]+content=["\']([^"\']+)["\']', flags: "i" }
  ]);
  
  var executor = new NetworkTensorExecutor(config);
  var processedCount = 0;
  var skippedCount = 0;
  
  for (var i = 0; i < urls.length; i++) {
    var url = urls[i][0];
    var existingValue = existingResults[i][0];
    
    // Skip if no URL or already has result
    if (!url || existingValue) {
      skippedCount++;
      continue;
    }
    
    var result = executor.execute({ url: url });
    var rowNumber = i + 2;
    
    if (result.success && result.data) {
      // Prefer og:site_name over title
      var companyName = result.data.ogSiteName || result.data.title || "Unknown";
      sheet.getRange("B" + rowNumber).setValue(companyName);
      Logger.log("Row " + rowNumber + ": " + companyName);
    } else {
      sheet.getRange("B" + rowNumber).setValue("Error");
      Logger.log("Row " + rowNumber + ": Error - " + (result.error ? result.error.message : "Unknown"));
    }
    
    processedCount++;
  }
  
  Logger.log("═══════════════════════════════════════");
  Logger.log("Enrichment Complete");
  Logger.log("Processed: " + processedCount);
  Logger.log("Skipped: " + skippedCount);
  Logger.log("Metrics: " + JSON.stringify(executor.getMetrics()));
}


// ═══════════════════════════════════════════════════════════════
// MENU SETUP
// ═══════════════════════════════════════════════════════════════

/**
 * Creates custom menu on spreadsheet open
 */
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('Network Tensor')
    .addItem('Run Title Scraper', 'exampleTitleScraper')
    .addItem('Run API Fetcher', 'exampleApiFetcher')
    .addItem('Run Batch Processor', 'exampleBatchProcessor')
    .addItem('Run Multi-Field Extractor', 'exampleMultiFieldExtractor')
    .addItem('Run Error Handling Demo', 'exampleErrorHandling')
    .addItem('Run Enrichment Workflow', 'exampleEnrichmentWorkflow')
    .addToUi();
}
