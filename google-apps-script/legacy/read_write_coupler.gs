function onOpen() { 
try { 
var ui = SpreadsheetApp.getUi(); 
ui.createMenu('Custom Menu') 
.addItem('Run Process Data', 'processData') .addToUi(); 
Logger.log("Menu created successfully."); } catch (e) { 
Logger.log("Error in onOpen: " + e.message); console.error("Error in onOpen: " + e.message); } 
} 
function getConfigRangeHandler() { 
return { 
useSelector: { 
"1.A.1": { localOrNetworkRequest: true } }, 
accessSheetSetUniformRow: { 
"1.B.1": { getSpreadsheetApp: SpreadsheetApp }, "1.B.2": { getValueStartRow: 2 } 
}, 
stepOneReadHandler: { 
"1.C.1": { getValueReadSheet: 'Enrich' }, "1.D.1": { getValuesReadStartColumn: "A" }, "1.D.2": { getValuesReadEndColumn: "" } 
}, 
stepOneWriteHandler: { 
"1.C.2": { getValueWriteSheet: "" }, 
"1.D.3": { setValuesWriteStartColumn: "C" }, "1.D.4": { setValuesWriteEndColumn: "" }, }, 
rangeHandler: { 
// SingleRead to SingleWrite 
"1.E.1": { singleReadSingleWrite: true }, "1.F.1": { directMapping: true }, 
"1.F.2": { uniqueList: false }, 
"1.F.3": { alphabeticalAscending: false }, "1.F.4": { alphabeticalDescending: false }, // SingleRead to MultipleWrite 
"1.E.2": { singleReadMultipleWrite: false }, "1.G.1": { repeatSourceData: false }, 
"1.G.2": { splitSourceData: false }, 
// MultipleRead to SingleWrite
"1.E.3": { multipleReadSingleWrite: false }, 
"1.H.1": { concatenateData: false }, 
"1.H.2": { firstNonBlankValue: false }, 
// MultipleRead to MultipleWrite 
"1.E.4": { multipleReadMultipleWrite: false }, 
"1.I.1": { directMapping: false } 
}, 
overwriteTarget: { 
"1.J.1": { overWriteExistingTargetData: false } 
}, 
stepOneHeader: { 
"1.K.1": { setValueDynamicHeader: true }, 
"1.K.2": { setValueHeaderText: '' } 
} 
}; 
} 
function validateRangeHandlerSettings(config) { 
let parentKeys = ["1.E.1", "1.E.2", "1.E.3", "1.E.4"]; 
let valid = false; 
parentKeys.forEach(parentKey => { 
if (config.rangeHandler[parentKey]) { 
valid = true; 
let childSettings = Object.keys(config.rangeHandler).filter(key => 
key.startsWith(parentKey.replace("E", "F").replace("E", "G").replace("E", "H").replace("E", "I"))); 
let childTrueCount = childSettings.reduce((count, key) => count + (config.rangeHandler[key] ? 1 : 0), 0); 
if (childTrueCount !== 1) { 
throw new Error("Exactly one child range handler setting must be true for the selected parent."); 
} 
} 
}); 
if (!valid) { 
throw new Error("Exactly one parent range handler setting must be true."); } 
} 
function processData() { 
const config = getConfigRangeHandler(); 
Logger.log("Loaded configuration: %s", JSON.stringify(config)); 
validateRangeHandlerSettings(config);
Logger.log("Range handler settings: %s", JSON.stringify(config.rangeHandler)); 
const spreadsheet = SpreadsheetApp.getActiveSpreadsheet(); 
Logger.log("Loaded spreadsheet: %s", spreadsheet.getName()); 
const readSheetName = config.stepOneReadHandler["1.C.1"].getValueReadSheet; const writeSheetName = config.stepOneWriteHandler["1.C.2"].getValueWriteSheet || readSheetName; Logger.log("Read sheet name: %s", readSheetName); 
Logger.log("Write sheet name: %s", writeSheetName); 
const readSheet = spreadsheet.getSheetByName(readSheetName); 
const writeSheet = spreadsheet.getSheetByName(writeSheetName); 
const startRow = config.accessSheetSetUniformRow["1.B.2"].getValueStartRow; const startColumn = config.stepOneReadHandler["1.D.1"].getValuesReadStartColumn; const endColumn = config.stepOneReadHandler["1.D.2"].getValuesReadEndColumn || startColumn; const readRange = readSheet.getRange(startRow, columnToIndex(startColumn), 
readSheet.getLastRow() - startRow + 1, columnToIndex(endColumn) - columnToIndex(startColumn) + 1); 
Logger.log("Data range to read: %s", readRange.getA1Notation()); 
const data = readRange.getValues().filter(row => row.some(cell => cell !== "")); Logger.log("Retrieved data: %s", JSON.stringify(data)); 
const writeStartColumn = config.stepOneWriteHandler["1.D.3"].setValuesWriteStartColumn; const writeEndColumn = config.stepOneWriteHandler["1.D.4"].setValuesWriteEndColumn || writeStartColumn; 
const writeRange = writeSheet.getRange(startRow, columnToIndex(writeStartColumn), data.length, columnToIndex(writeEndColumn) - columnToIndex(writeStartColumn) + 1); 
Logger.log("Write range: %s", writeRange.getA1Notation()); 
if (config.overwriteTarget["1.J.1"].overWriteExistingTargetData) { 
writeRange.setValues(data); 
} else { 
const destinationData = writeRange.getValues(); 
const writableData = data.map((row, i) => (destinationData[i][0] === '' ? row : destinationData[i]));
writeRange.getSheet().getRange(writeRange.getRow(), writeRange.getColumn(), writableData.length, writableData[0].length) 
.setValues(writableData); 
} 
manageHeaders(config, readSheet, writeSheet, startColumn, writeStartColumn); } 
function manageHeaders(config, readSheet, writeSheet, readColumn, writeColumn) { if (config.stepOneHeader["1.K.1"].setValueDynamicHeader) { 
const headerValue = readSheet.getRange(1, columnToIndex(readColumn)).getValue(); writeSheet.getRange(1, columnToIndex(writeColumn)).setValue(headerValue); } else if (config.stepOneHeader["1.K.2"].setValueHeaderText !== '') { writeSheet.getRange(1, 
columnToIndex(writeColumn)).setValue(config.stepOneHeader["1.K.2"].setValueHeaderText); } 
} 
function columnToIndex(column) { 
let index = 0; 
for (let i = 0; i < column.length; i++) { 
index = index * 26 + column.charCodeAt(i) - 'A'.charCodeAt(0) + 1; } 
return index; 
} 
function columnToLetter(index) { 
let letter = ''; 
while (index > 0) { 
let remainder = (index - 1) % 26; 
letter = String.fromCharCode(65 + remainder) + letter; 
index = Math.floor((index - 1) / 26); 
} 
return letter; 
} 
Introduction
The script is designed to process data within a Google Sheets spreadsheet. It includes functions for initializing the script, reading configuration settings, validating these settings, reading data from a specified range, writing data to another range based on certain conditions, and managing headers. 
Script Breakdown 
onOpen Function 
● Purpose: This function is triggered when the Google Sheets document is opened. 
● Functionality: It creates a custom menu item called 'Custom Menu' in the Google Sheets UI, which includes an option to run the processData function. This menu is added to the spreadsheet's UI for easy access. 
getConfigRangeHandler Function 
● Purpose: This function returns a configuration object that contains various settings needed for data processing. 
● Functionality: The configuration includes: 
○ useSelector: Decides whether to run a local or network request. ○ accessSheetSetUniformRow: Provides spreadsheet access and specifies the starting row for data processing. 
○ stepOneReadHandler: Specifies the sheet and columns from which data should be read. 
○ stepOneWriteHandler: Specifies the sheet and columns to which data should be written. 
○ rangeHandler: Defines how data should be read and written, including various modes for single or multiple reads and writes. ○ overwriteTarget: Specifies whether existing target data should be overwritten. 
○ stepOneHeader: Manages headers for the read and write operations. validateRangeHandlerSettings Function 
● Purpose: Ensures the configuration settings are valid.
● Functionality: It checks that exactly one parent range handler setting and its corresponding child setting are true. If this condition is not met, it throws an error. This validation ensures the script has a clear and unambiguous instruction on how to handle data ranges. 
processData Function 
● Purpose: This is the core function that processes the data according to the configuration settings. 
● Functionality: 
○ Configuration and Validation: Loads the configuration using getConfigRangeHandler and validates it using 
validateRangeHandlerSettings. 
○ Spreadsheet and Sheets Loading: Retrieves the active spreadsheet and the read/write sheet names from the configuration. It logs the names of the loaded spreadsheet and sheets. 
○ Range Determination: Determines the range of cells to read from and write to based on the starting row and columns specified in the configuration. 
○ Data Retrieval: Reads the data from the specified range, filtering out any rows that are entirely blank. 
○ Write Logic: 
■ If overWriteExistingTargetData is true, it writes all source values directly to the destination range. 
■ If false, it only writes to blank cells in the destination range. This is done by comparing the source and destination data and writing only to cells that are blank in the 
destination range. 
○ Header Management: Calls manageHeaders to handle headers based on the configuration settings. 
manageHeaders Function 
● Purpose: Manages the headers for the write operations. 
● Functionality: 
○ Dynamic Header Setting: If setValueDynamicHeader is true, it copies the header from the source range to the destination range.
○ Static Header Setting: If setValueDynamicHeader is false and setValueHeaderText is not empty, it sets the header in the 
destination range to the specified static text. 
Helper Functions (columnToIndex and columnToLetter) 
● Purpose: These functions convert column letters to their respective indices and vice versa. 
● Functionality: 
○ columnToIndex: Converts a column letter (e.g., 'A') to a numerical index (e.g., 1). 
○ columnToLetter: Converts a numerical index (e.g., 1) to a column letter (e.g., 'A'). 
Detailed Process Flow 
1. Initialization: When the Google Sheets document is opened, the onOpen function adds a custom menu with an option to run the processData function. 
2. Configuration Loading: The processData function starts by loading and validating the configuration settings using getConfigRangeHandler and validateRangeHandlerSettings. 
3. Spreadsheet and Sheets Setup: The script retrieves the active spreadsheet and determines the read and write sheets based on the configuration. 
4. Range Calculation: The script calculates the ranges for reading and writing data based on the start row and column settings. 
5. Data Retrieval: The script reads the data from the specified range, filtering out any completely blank rows. 
6. Data Processing: 
○ If overWriteExistingTargetData is true, the script writes all source data directly to the destination range. 
○ If false, it compares the source and destination data and only writes to blank cells in the destination range. 
7. Header Management: The script manages headers by either copying the source header to the destination or setting a specified static header text.
8. Completion: The script completes its run, having processed the data according to the specified logic and configuration. 
This detailed explanation covers the entire script's functionality, providing insight into each part of the code and how it works together to achieve the desired data processing tasks in Google Sheets