function onOpen() { 
var ui = SpreadsheetApp.getUi(); 
ui.createMenu('RegEx Engine') 
.addItem('Execute Script', 'executeScript') 
.addToUi(); 
} 
function getConfig() { 
return { 
// Source Handler 
stepOneSourceHandler: { 
accessSheet: { 
activeSheet: SpreadsheetApp, 
sheetName: 'Enrich', 
}, 
sourceRanges: { 
dynamicArray: true, 
toggleSourceRange1: "A", 
toggleSourceRange2: "", 
startSourceRow: 2, 
stepOneSourceBlankReplacement: "Attempted" 
}, 
encodeSource: true, 
}, 
// PreFetch Handler 
stepTwoPreFetchHandler: { 
formatCheck: { 
urlPattern: ".*", 
urlPatternGlobalSettings: 'gi' 
}, 
}, 
// Fetch Handler 
stepThreeFetchHandler: { 
fetchTool: { 
fetchWith: UrlFetchApp, 
}, 
}, 
// PostFetch Handler 
stepFourPostFetchHandler: { 
regExHandler: { 
useRegExHandler: true, 
regEx: "<title[^>]*>([^<]+)<\\/title>", 
regExFlag: 'i' 
}, 
DOMTreeHandler: { 
useDOMHandler: true, 
metaTagProperty: "og:site_name", 
titleTag: "title", 
headerTags: ["h1", "h2"], 
companySpecificAttributes: [ 
{ tag: "div", attribute: "class", value: "company-name" }, { tag: "span", attribute: "id", value: "companyName" } ], 
schemaOrg: { tag: "span", attribute: "itemprop", value: "name" } }, 
}, 
// Results Handler 
stepFiveResultsHandler: { 
normalizer: { 
normalizeLower: true, 
normalizeDeduplicate: true, 
}, 
decodedResults: { 
decodeResults: true,
entities: { 
'&amp;': '&', 
'&#038;': '&', 
'&#8211;': '–', 
} 
}, 
maxAllowedResults: { 
maxAllowed: 5000, 
}, 
writeResultsTo: { 
resultSpecs: { 
writeResultsDynamicArrayPlus1: false, 
overWriteCurrentResults: false, 
clearDestinationColumns: false, 
}, 
rangeWrittenTo: { 
toggleHeader: { 
writeHeader: true, 
headerValue: "DBA", 
headerRow: 1, 
}, 
toggleWriteRange1: "B", 
toggleWriteRange2: "", 
startDestinationRow: 2 
}, 
} 
} 
}; 
} 
///// Step One: Source Handler 
function stepOneTaskGetSheet() { 
try { 
Logger.log('Step 1 - Start: stepOneTaskGetSheet'); 
var stepOneAccessSheetConfig = getConfig().stepOneSourceHandler.accessSheet; Logger.log('Step 1 - Retrieved configuration for accessSheet.'); 
var stepOneActiveSpreadsheet = stepOneAccessSheetConfig.activeSheet.getActiveSpreadsheet(); if (!stepOneActiveSpreadsheet) { 
Logger.log('Step 1 - Active sheet not found.'); 
return null; 
} 
Logger.log('Step 1 - Accessing sheet: ' + stepOneAccessSheetConfig.sheetName); return stepOneActiveSpreadsheet.getSheetByName(stepOneAccessSheetConfig.sheetName); } catch (error) { 
Logger.log('Step 1 - Error in stepOneTaskGetSheet: ' + error.message); 
return null; 
} 
} 
function stepOneTaskGetURLs() { 
try { 
Logger.log('Step 1 - Start: stepOneTaskGetURLs'); 
var stepOneSourceRangesConfig = getConfig().stepOneSourceHandler.sourceRanges; Logger.log('Step 1 - Retrieved configuration for sourceRanges.'); 
var stepOneSheet = stepOneTaskGetSheet(); 
if (!stepOneSheet) { 
Logger.log('Step 1 - Sheet not found.'); 
return { urls: [], rowIndexes: [] }; 
} 
var stepOneStartColumn = indexHelper(stepOneSourceRangesConfig.toggleSourceRange1); var stepOneEndColumn = stepOneSourceRangesConfig.toggleSourceRange2 ? 
indexHelper(stepOneSourceRangesConfig.toggleSourceRange2) : stepOneStartColumn;
Logger.log('Step 1 - Column range: ' + stepOneSourceRangesConfig.toggleSourceRange1 + ' to ' + stepOneSourceRangesConfig.toggleSourceRange2); 
var stepOneRange = stepOneSheet.getRange(stepOneSourceRangesConfig.startSourceRow, stepOneStartColumn, stepOneSheet.getLastRow() - stepOneSourceRangesConfig.startSourceRow + 1, stepOneEndColumn - stepOneStartColumn + 1); var stepOneValues = stepOneRange.getValues(); 
Logger.log('Step 1 - Values from sheet:'); 
for (var i = 0; i < stepOneValues.length; i++) { 
Logger.log(stepOneValues[i]); 
} 
var stepOneURLs = []; 
var stepOneRowIndexes = []; 
stepOneValues.forEach((row, rowIndex) => { 
row.forEach((url, colIndex) => { 
if (!url) { 
url = stepOneSourceRangesConfig.stepOneSourceBlankReplacement; 
} 
stepOneURLs.push(url); 
stepOneRowIndexes.push(stepOneSourceRangesConfig.startSourceRow + rowIndex); 
}); 
}); 
if (stepOneSourceRangesConfig.dynamicArray) { 
stepOneURLs = stepOneURLs.map(url => url.split("/n")).flat(); 
} 
Logger.log('Step 1 - Retrieved URLs with blanks replaced:'); 
for (var j = 0; j < stepOneURLs.length; j++) { 
Logger.log(stepOneURLs[j]); 
} 
return { urls: stepOneURLs, rowIndexes: stepOneRowIndexes }; 
} catch (error) { 
Logger.log('Step 1 - Error in stepOneTaskGetURLs: ' + error.message); 
return { urls: [], rowIndexes: [] }; 
} 
} 
///// Step Two: PreFetch Handler 
function stepTwoTaskValidateURLs(urls) { 
try { 
Logger.log('Step 2 - Start: stepTwoTaskValidateURLs'); 
var stepTwoFormatCheckConfig = getConfig().stepTwoPreFetchHandler.formatCheck; 
Logger.log('Step 2 - Retrieved configuration for formatCheck.'); 
var stepTwoPattern = new RegExp(stepTwoFormatCheckConfig.urlPattern, 
stepTwoFormatCheckConfig.urlPatternGlobalSettings); 
Logger.log('Step 2 - Validating URLs with pattern: ' + stepTwoFormatCheckConfig.urlPattern); var stepTwoValidURLs = urls.filter(url => stepTwoPattern.test(url)); 
Logger.log('Step 2 - Valid URLs:'); 
for (var i = 0; i < stepTwoValidURLs.length; i++) { 
Logger.log(stepTwoValidURLs[i]); 
} 
return stepTwoValidURLs; 
} catch (error) { 
Logger.log('Step 2 - Error in stepTwoTaskValidateURLs: ' + error.message); 
return []; 
} 
} 
///// Step Three: Fetch HTML content 
function stepThreeTaskFetchHTML(url) { 
var stepThreeFetchToolConfig = getConfig().stepThreeFetchHandler.fetchTool; 
Logger.log('Step 3 - Start: stepThreeTaskFetchHTML for URL: ' + url); 
if (url === getConfig().stepOneSourceHandler.sourceRanges.stepOneSourceBlankReplacement) { Logger.log('Step 3 - Skipping fetch for URL: ' + url);
return stepThreeFetchToolConfig.stepOneSourceBlankReplacement; 
} 
try { 
var stepThreeResponse = stepThreeFetchToolConfig.fetchWith.fetch(url, { muteHttpExceptions: true }); if (stepThreeResponse.getResponseCode() == 200) { 
var stepThreeHTMLContent = stepThreeResponse.getContentText(); 
Logger.log('Step 3 - Fetched HTML content (truncated to 1000 chars): ' + stepThreeHTMLContent.substring(0, 1000)); return stepThreeHTMLContent; 
} else { 
Logger.log('Step 3 - Failed to fetch HTML content for URL: ' + url + ' - Response code: ' + stepThreeResponse.getResponseCode()); 
return stepThreeFetchToolConfig.stepOneSourceBlankReplacement; 
} 
} catch (e) { 
Logger.log('Step 3 - Error fetching HTML content for URL: ' + url + ' - ' + e.message); 
return stepThreeFetchToolConfig.stepOneSourceBlankReplacement; 
} 
} 
///// Step Four: PostFetch Handler 
function stepFourTaskExtractContent(htmlContent) { 
var stepFourRegExHandlerConfig = getConfig().stepFourPostFetchHandler.regExHandler; 
Logger.log('Step 4 - Start: stepFourTaskExtractContent'); 
if (stepFourRegExHandlerConfig.useRegExHandler && htmlContent) { 
try { 
var stepFourPattern = new RegExp(stepFourRegExHandlerConfig.regEx, stepFourRegExHandlerConfig.regExFlag); var stepFourMatch = htmlContent.match(stepFourPattern); 
if (stepFourMatch && stepFourMatch[1]) { 
var stepFourExtractedContent = stepFourMatch[1].trim(); 
Logger.log('Step 4 - Extracted content with regex: ' + stepFourExtractedContent); 
return stepFourExtractedContent; 
} 
} catch (error) { 
Logger.log('Step 4 - Error in stepFourTaskExtractContent: ' + error.message); 
return null; 
} 
} 
return null; 
} 
///// Step Five: Results Handler 
function stepFiveTaskWriteResults(results, rowIndexes) { 
var stepFiveConfig; 
try { 
Logger.log('Step 5 - Start: stepFiveTaskWriteResults'); 
stepFiveConfig = getConfig().stepFiveResultsHandler; 
Logger.log('Step 5 - Retrieved configuration for ResultsHandler.'); 
} catch (error) { 
Logger.log('Step 5 - Error in retrieving configuration in stepFiveTaskWriteResults: ' + error.message); return; 
} 
results = stepFiveTaskNormalize(results, stepFiveConfig); 
results = stepFiveTaskDecode(results, stepFiveConfig); 
results = stepFiveTaskLimitResults(results, stepFiveConfig); 
var stepFiveSheet = stepOneTaskGetSheet(); 
if (!stepFiveSheet) { 
Logger.log('Step 5 - Sheet not found.'); 
return; 
}
var column = indexHelper(stepFiveConfig.writeResultsTo.rangeWrittenTo.toggleWriteRange1); var dataToWrite = []; 
// Collect data to write 
results.forEach((result, index) => { 
var row = rowIndexes[index]; 
var cell = stepFiveSheet.getRange(row, column); 
// Check if the cell already has a value 
if (cell.getValue() !== '') { 
Logger.log('Step 5 - Skipping row ' + row + ' because it already has a value.'); 
return; 
} 
if (!result || result === getConfig().stepOneSourceHandler.sourceRanges.stepOneSourceBlankReplacement) { result = stepFiveConfig.writeResultsTo.ifNoResultsWrite || result; 
} 
if (stepFiveConfig.writeResultsTo.resultSpecs.writeResultsDynamicArrayPlus1) { 
var existingValue = cell.getValue(); 
if (existingValue) { 
result = existingValue + "/n" + result; 
} 
} 
dataToWrite.push({ row: row, value: result }); 
}); 
// Write header if required 
stepFiveTaskWriteHeader(stepFiveSheet, column, stepFiveConfig); 
// Write all collected data at once 
dataToWrite.forEach(item => { 
stepFiveSheet.getRange(item.row, column).setValue(item.value); 
Logger.log('Step 5 - Writing result at row: ' + item.row + ', column: ' + column + ', result: ' + item.value); }); 
Logger.log('Step 5 - Results written.'); 
} 
function stepFiveTaskNormalize(results, config) { 
Logger.log('Step 5 - Starting normalization of results.'); 
if (config.normalizer.normalizeLower) { 
results = results.map(result => result.toLowerCase()); 
Logger.log('Step 5 - Results after lowercasing:'); 
for (var i = 0; i < results.length; i++) { 
Logger.log(results[i]); 
} 
} 
if (config.normalizer.normalizeDeduplicate) { 
let stepFiveUniqueResults = []; 
results.forEach(result => { 
let uniqueRowResults = [...new Set(result.split('/n'))].join('/n'); 
stepFiveUniqueResults.push(uniqueRowResults); 
}); 
results = stepFiveUniqueResults; 
Logger.log('Step 5 - Results after row-by-row deduplication:'); 
for (var j = 0; j < results.length; j++) { 
Logger.log(results[j]); 
} 
} 
return results; 
} 
function stepFiveTaskDecode(results, config) {
Logger.log('Step 5 - Starting decoding of results.'); 
if (config.decodedResults.decodeResults) { 
results = results.map(result => decodeHtmlEntities(result)); 
Logger.log('Step 5 - Results after decoding:'); 
for (var i = 0; i < results.length; i++) { 
Logger.log(results[i]); 
} 
} 
return results; 
} 
function stepFiveTaskLimitResults(results, config) { 
Logger.log('Step 5 - Starting limiting of results.'); 
if (results.length > config.maxAllowedResults.maxAllowed) { 
results = results.slice(0, config.maxAllowedResults.maxAllowed); 
Logger.log('Step 5 - Results after limiting:'); 
for (var i = 0; i < results.length; i++) { 
Logger.log(results[i]); 
} 
} 
return results; 
} 
function stepFiveTaskWriteHeader(sheet, column, config) { 
if (config.writeResultsTo.rangeWrittenTo.toggleHeader.writeHeader) { 
var stepFiveHeaderRange = sheet.getRange(config.writeResultsTo.rangeWrittenTo.toggleHeader.headerRow, column); stepFiveHeaderRange.setValue(config.writeResultsTo.rangeWrittenTo.toggleHeader.headerValue); Logger.log('Step 5 - Writing header with value: ' + config.writeResultsTo.rangeWrittenTo.toggleHeader.headerValue); } 
} 
function stepFiveTaskClearDestinationColumns(sheet, column, config) { 
if (config.writeResultsTo.resultSpecs.clearDestinationColumns) { 
var stepFiveClearRange = sheet.getRange(config.writeResultsTo.rangeWrittenTo.startDestinationRow, column, sheet.getLastRow(), 1); 
stepFiveClearRange.clearContent(); 
Logger.log('Step 5 - Clearing destination columns from row: ' + 
config.writeResultsTo.rangeWrittenTo.startDestinationRow + ' to end.'); 
} 
} 
///// Helper Functions 
function decodeHtmlEntities(str) { 
var stepFiveEntities = getConfig().stepFiveResultsHandler.decodedResults.entities; 
return str.replace(/(&amp;|&#038;|&#8211;)/g, function (match) { 
return stepFiveEntities[match] || match; 
}); 
} 
function indexHelper(column) { 
var alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; 
var index = alphabet.indexOf(column.toUpperCase()) + 1; 
return index; 
} 
///// Main Execution Function 
function executeScript() { 
Logger.log('Executing script RegEx Engine'); 
// Step 1: Get URLs from sheet 
var stepOneResult; 
try {
Logger.log('Step 1 - Start: Get URLs from sheet'); 
stepOneResult = stepOneTaskGetURLs(); 
Logger.log('Step 1 - Retrieved URLs and RowIndexes'); 
for (var i = 0; i < stepOneResult.urls.length; i++) { 
Logger.log('URL: ' + stepOneResult.urls[i]); 
} 
for (var j = 0; j < stepOneResult.rowIndexes.length; j++) { 
Logger.log('Row Index: ' + stepOneResult.rowIndexes[j]); 
} 
} catch (error) { 
Logger.log('Step 1 - Error in stepOneTaskGetURLs: ' + error.message); return; 
} 
if (stepOneResult.urls.length === 0) { 
Logger.log('No URLs found.'); 
return; 
} 
// Step 2: Validate URLs 
var stepTwoValidURLs; 
try { 
Logger.log('Step 2 - Start: Validate URLs'); 
stepTwoValidURLs = stepTwoTaskValidateURLs(stepOneResult.urls); 
Logger.log('Step 2 - Retrieved valid URLs'); 
for (var k = 0; k < stepTwoValidURLs.length; k++) { 
Logger.log('Valid URL: ' + stepTwoValidURLs[k]); 
} 
} catch (error) { 
Logger.log('Step 2 - Error in stepTwoTaskValidateURLs: ' + error.message); return; 
} 
// Step 3: Fetch HTML content for each URL 
var stepThreeResults = []; 
try { 
Logger.log('Step 3 - Start: Fetch HTML content'); 
stepOneResult.urls.forEach((url, index) => { 
var stepThreeHTMLContent = stepThreeTaskFetchHTML(url); 
var stepThreeExtractedContent = stepFourTaskExtractContent(stepThreeHTMLContent) || getConfig().stepOneSourceHandler.sourceRanges.stepOneSourceBlankReplacement; stepThreeResults.push(stepThreeExtractedContent); 
}); 
Logger.log('Step 3 - Extracted content'); 
for (var l = 0; l < stepThreeResults.length; l++) { 
Logger.log('Extracted content: ' + stepThreeResults[l]); 
} 
} catch (error) { 
Logger.log('Step 3 - Error in fetching and extracting content: ' + error.message); return; 
} 
// Step 4: Write results back to the sheet 
try { 
Logger.log('Step 4 - Start: Write results back to the sheet'); 
stepFiveTaskWriteResults(stepThreeResults, stepOneResult.rowIndexes); } catch (error) { 
Logger.log('Step 4 - Error in stepFiveTaskWriteResults: ' + error.message); return; 
} 
Logger.log('Script RegEx Engine execution completed'); 
}