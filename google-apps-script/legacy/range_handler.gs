function RangeHandler() { 
const configRangeHandler = getConfigRangeHandler(); 
if (configRangeHandler.useSelector.directDataTransferRequest) { runDirectDataTransfer(configRangeHandler); 
} 
if (configRangeHandler.useSelector.urlFetchAppRequest) { runUrlFetchAppRequests(configRangeHandler); 
} 
} 
function getConfigRangeHandler() { 
return { 
useSelector:{ 
directDataTransferRequest: true, 
urlFetchAppRequest: false, 
}, 
stepOneDynamicArrayHandler: { 
stepOneSourceHandler: { 
"1.A.1": { stepOneaccessSpreadsheetApp: SpreadsheetApp }, "1.A.2": { stepOneReadSheet: 'Enrich' }, 
"1.A.3": { startRow: 2 }, 
stepOneReadSourceData: { 
"1.B.1": { stepOneTogglePrimaryData: "A" }, 
"1.C.1": { toggleStartSecondaryDataRange: "" }, 
"1.C.2": { toggleEndSecondaryDataRange: "" } 
} 
} 
}, 
stepTwoDynamicArrayHandler: { 
stepTwoResultsHandler: { 
"2.A.1": { stepOneWriteResultsToSheet: 'Sheet6' }, writeSpecifications: { 
"2.B.1": { stepOneOverWriteExistingData: false }, "2.C.1": { stepTwoClearCells: false } 
}, 
stepTwoTogglingRangeHangler: { 
// Manual toggles for single column range handling "2.C.1": { singleColDirectMapLogic: true }, 
"2.C.2": { singleColStackUniqueList: false }, 
"2.C.3": { singleColCascadeColumns: false }, 
// Manual toggles for multiple columns range handling "2.D.1": { multiColDirectMapLogic: false }, 
"2.D.2": { multiColTransposeColumnsToRows: false }, "2.D.3": { multiColStackColumns: false }, 
"2.D.4": { multiColMergeColumns: false }, 
"2.D.5": { multiColDuplicateColumns: false }, 
"2.D.6": { multiColShiftColumns: false }, 
"2.D.7": { multiColSplitColumns: false } 
}, 
stepTwoToggleHeader: { 
"2.E.1": { stepTwoHeaderValue: false }, 
"2.E.2": { stepTwoHeaderValueText: 'Hekki' } 
},
stepTwoWriteResultsTo: { 
stepTwoWriteSingleColumnOfURLs: { 
"2.F.1": { stepTwoToggleWritePrimaryData: "B" }, 
"2.F.2": { stepTwoToggleWriteStartSecondaryDataRange: "" }, 
"2.F.3": { stepTwoToggleWriteEndSecondaryDataRange: "" } 
} 
} 
} 
} 
}; 
} 
function runDirectDataTransfer(config) { 
const ss = config.stepOneDynamicArrayHandler.stepOneSourceHandler["1.A.1"].stepOneaccessSpreadsheetApp.getActiveSpreadsheet(); const sourceSheetObj = ss.getSheetByName(config.stepOneDynamicArrayHandler.stepOneSourceHandler["1.A.2"].stepOneReadSheet); const targetSheetName = config.stepTwoDynamicArrayHandler.stepTwoResultsHandler["2.A.1"].stepOneWriteResultsToSheet; 
const targetSheetObj = targetSheetName ? ss.getSheetByName(targetSheetName) : sourceSheetObj; 
const startRow = config.stepOneDynamicArrayHandler.stepOneSourceHandler["1.A.3"].startRow; 
if (!sourceSheetObj || (!targetSheetName && !targetSheetObj)) { 
Logger.log('Source or target sheet not found'); 
return; 
} 
if (!isAnyFeatureEnabled(config)) { 
Logger.log('No feature is enabled, exiting function.'); 
return; 
} 
const readSingleCol = config.stepOneDynamicArrayHandler.stepOneSourceHandler.stepOneReadSourceData["1.B.1"].stepOneTogglePrimaryData; const readRangeMarkerStart = config.stepOneDynamicArrayHandler.stepOneSourceHandler.stepOneReadSourceData["1.C.1"].toggleStartSecondaryDataRange; const readRangeMarkerEnd = config.stepOneDynamicArrayHandler.stepOneSourceHandler.stepOneReadSourceData["1.C.2"].toggleEndSecondaryDataRange; const writeSingleCol = 
config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoWriteResultsTo.stepTwoWriteSingleColumnOfURLs["2.F.1"].stepTwoToggleWritePrimaryData; 
const isSingleColRead = readSingleCol !== ""; 
const isSingleColWrite = writeSingleCol !== ""; 
const isMultiColRead = readRangeMarkerStart !== "" && readRangeMarkerEnd !== ""; 
const isMultiColWrite = 
config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoWriteResultsTo.stepTwoWriteSingleColumnOfURLs["2.F.2"].stepTwoToggleWriteStartSecondaryDataRange !== "" && 
config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoWriteResultsTo.stepTwoWriteSingleColumnOfURLs["2.F.3"].stepTwoToggleWriteEndSecondaryDataRange !== ""; 
Logger.log(`isSingleColRead: ${isSingleColRead}, isSingleColWrite: ${isSingleColWrite}, isMultiColRead: ${isMultiColRead}, isMultiColWrite: ${isMultiColWrite}`); 
if (isSingleColRead && isSingleColWrite) { 
handleSingleColReadWriteStepOneStepTwo(sourceSheetObj, targetSheetObj, { 
readSingleCol, writeSingleCol, startRow, 
singleColDirectMapLogic: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.C.1"].singleColDirectMapLogic, singleColStackUniqueList: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.C.2"].singleColStackUniqueList, singleColCascadeColumns: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.C.3"].singleColCascadeColumns, stepTwoHeaderValue: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoToggleHeader["2.E.1"].stepTwoHeaderValue, stepTwoHeaderValueText: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoToggleHeader["2.E.2"].stepTwoHeaderValueText, stepOneOverWriteExistingData: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.writeSpecifications["2.B.1"].stepOneOverWriteExistingData
}); 
} 
if (isMultiColRead && isMultiColWrite) { 
handleMultiColReadWriteStepOneStepTwo(sourceSheetObj, targetSheetObj, { 
readRangeMarkerStart, readRangeMarkerEnd, writeRangeMarkerStart, 
writeRangeMarkerEnd, startRow, 
multiColDirectMapLogic: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.D.1"].multiColDirectMapLogic, multiColTransposeColumnsToRows: 
config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.D.2"].multiColTransposeColumnsToRows, multiColStackColumns: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.D.3"].multiColStackColumns, multiColMergeColumns: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.D.4"].multiColMergeColumns, multiColDuplicateColumns: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.D.5"].multiColDuplicateColumns, multiColShiftColumns: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.D.6"].multiColShiftColumns, multiColSplitColumns: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler["2.D.7"].multiColSplitColumns, stepTwoHeaderValue: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoToggleHeader["2.E.1"].stepTwoHeaderValue, stepTwoHeaderValueText: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoToggleHeader["2.E.2"].stepTwoHeaderValueText, stepOneOverWriteExistingData: config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.writeSpecifications["2.B.1"].stepOneOverWriteExistingData }); 
} 
} 
function runUrlFetchAppRequests(config) { 
// Placeholder for the URL fetch app request logic 
Logger.log("Running URL Fetch App Requests"); 
} 
function isAnyFeatureEnabled(config) { 
const toggles = config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoTogglingRangeHangler; 
const headers = config.stepTwoDynamicArrayHandler.stepTwoResultsHandler.stepTwoToggleHeader; 
return Object.values(toggles).some(toggle => Object.values(toggle).includes(true)) || 
headers["2.E.1"].stepTwoHeaderValue || headers["2.E.2"].stepTwoHeaderValueText !== ''; 
} 
function handleSingleColReadWriteStepOneStepTwo(sourceSheetObj, targetSheetObj, config) { 
try { 
var singleColSourceRangeStepOne = sourceSheetObj.getRange(`${config.readSingleCol}${config.startRow}:${config.readSingleCol}`); var singleColDataStepOne = singleColSourceRangeStepOne.getValues(); 
if (config.stepOneOverWriteExistingData) { 
targetSheetObj.getRange(`${config.writeSingleCol}${config.startRow}:${config.writeSingleCol}`).clear(); // Clear only the relevant column } 
handleHeaders(sourceSheetObj, targetSheetObj, config, config.readSingleCol, config.writeSingleCol); 
if (config.stepOneOverWriteExistingData) { 
processSingleColDirectMapLogicStepOneStepTwo(singleColDataStepOne, targetSheetObj, config.writeSingleCol, config.startRow); } else { 
var writableIndexes = sandboxWritabilityCheck(config, targetSheetObj, config.writeSingleCol, config.startRow, singleColDataStepOne.length); processSingleColDirectMapLogicStepOneStepTwoSelective(singleColDataStepOne, targetSheetObj, config.writeSingleCol, config.startRow, writableIndexes); } 
} catch (error) { 
Logger.log(`handleSingleColReadWriteStepOneStepTwo Error: ${error.message}`); 
} 
}
function handleHeaders(sourceSheetObj, targetSheetObj, config, readCol, writeCol) { 
if (config.stepTwoHeaderValue) { 
var headers = sourceSheetObj.getRange(`${readCol}1:${readCol}1`).getValues()[0]; 
targetSheetObj.getRange(1, letterToColumn(writeCol), 1, headers.length).setValues([headers]); 
} else if (config.stepTwoHeaderValueText) { 
targetSheetObj.getRange(1, letterToColumn(writeCol)).setValue(config.stepTwoHeaderValueText); 
} 
} 
function processSingleColDirectMapLogicStepOneStepTwo(singleColDataStepOne, targetSheetObjStepTwo, writeSingleColStepTwo, startRow) { try { 
var singleColTargetRangeStepTwo = targetSheetObjStepTwo.getRange(`${writeSingleColStepTwo}${startRow}:${writeSingleColStepTwo}`).offset(0, 0, singleColDataStepOne.length, 1); 
singleColTargetRangeStepTwo.setValues(singleColDataStepOne); 
} catch (error) { 
Logger.log(`processSingleColDirectMapLogicStepOneStepTwo Error: ${error.message}`); 
} 
} 
function processSingleColDirectMapLogicStepOneStepTwoSelective(singleColDataStepOne, targetSheetObjStepTwo, writeSingleColStepTwo, startRow, writableIndexes) { try { 
for (var i = 0; i < singleColDataStepOne.length; i++) { 
if (writableIndexes.includes(i)) { 
var cell = targetSheetObjStepTwo.getRange(`${writeSingleColStepTwo}${startRow + i}`); 
cell.setValue(singleColDataStepOne[i][0]); 
} 
} 
} catch (error) { 
Logger.log(`processSingleColDirectMapLogicStepOneStepTwoSelective Error: ${error.message}`); 
} 
} 
function sandboxWritabilityCheck(config, targetSheetObj, writeCol, startRow, numRows) { 
var writableIndexes = []; 
for (var i = 0; i < numRows; i++) { 
var cell = targetSheetObj.getRange(`${writeCol}${startRow + i}`); 
if (config.stepOneOverWriteExistingData || cell.getValue() === "") { 
writableIndexes.push(i); 
} 
} 
return writableIndexes; 
} 
// onOpen function to add a custom menu to the Google Sheets UI 
function onOpen() { 
var ui = SpreadsheetApp.getUi(); 
ui.createMenu('Custom Scripts') 
.addItem('Run RangeHandler', 'RangeHandler') 
.addToUi(); 
}
// Helper function to convert column letter to index 
function letterToColumn(letter) { 
let column = 0; 
let length = letter.length; 
for (let i = 0; i < length; i++) { 
column += (letter.charCodeAt(i) - 64) * Math.pow(26, length - i - 1); } 
return column; 
}