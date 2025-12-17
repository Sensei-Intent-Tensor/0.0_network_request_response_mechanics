const config = { 
sheetName: 'Master list', 
startRow: 2, 
emailTextColorWhite: 'C', 
checkboxColumn: 'B', 
randomCheckCount: 5, 
checkboxValue: true, 
statusColorColumns: ['A', 'B', 'C'], 
failColor: 'red', 
successColor: 'green', 
emailValidation: { 
folderDrivevalidate: 'Emailvalidation', 
sheetValidate: 'Emailvalidation Sales Board', 
tabToValidate: 'Sheet1', 
}, 
subjectColumn: 'F', 
recipientNameColumn: 'A', 
throttleDelay: 1000, 
}; 
// Main function to run the full process 
function autoCheckBoxConfig() { 
Logger.log('Initializing script...'); 
const sheet = getSheetByName(config.sheetName); 
if (!sheet) return; 
Logger.log('Starting process: clearing checkboxes and randomly selecting rows.'); 
resetCheckboxes(sheet); 
const selectedRows = randomlySelectRows(sheet);
if (selectedRows.length === 0) return; 
Logger.log('Proceeding to validate and send emails...'); 
const validationSpreadsheet = ensureValidationSheet(); // Get validation sheet once 
if (!validationSpreadsheet) { 
Logger.log('Failed to ensure validation sheet.'); 
return; 
} 
processEmails(sheet, selectedRows, validationSpreadsheet); 
// Uncheck all the selected checkboxes after processing 
uncheckSelectedCheckboxes(sheet, selectedRows); 
} 
// Helper to get sheet by name 
function getSheetByName(sheetName) { 
const sheet = 
SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName); if (!sheet) { 
Logger.log(`Error: Sheet '${sheetName}' not found.`); 
return null; 
} 
return sheet; 
} 
// Clear all checkboxes 
function resetCheckboxes(sheet) { 
const lastRow = sheet.getLastRow(); 
const checkboxRange = 
sheet.getRange(`${config.checkboxColumn}${config.startRow}:${config.checkboxCo lumn}${lastRow}`); 
checkboxRange.setValue(false); 
Logger.log('All checkboxes have been reset.'); 
}
// Randomly select rows with valid email addresses (white text) function randomlySelectRows(sheet) { 
const lastRow = sheet.getLastRow(); 
const textColorRange = 
sheet.getRange(`${config.emailTextColorWhite}${config.startRow}:${config.email TextColorWhite}${lastRow}`); 
const textColors = textColorRange.getFontColors(); 
let validRows = []; 
for (let i = 0; i < textColors.length; i++) { 
if (textColors[i][0].toLowerCase() === '#ffffff') { 
validRows.push(i + config.startRow); 
} 
} 
if (validRows.length < config.randomCheckCount) { 
Logger.log(`Not enough valid rows (${validRows.length}) to check ${config.randomCheckCount} boxes.`); 
return []; 
} 
const selectedRows = getRandomSubset(validRows, config.randomCheckCount); Logger.log(`Randomly selected rows: ${selectedRows.join(', ')}`); selectedRows.forEach(row => { 
sheet.getRange(`${config.checkboxColumn}${row}`).setValue(config.checkboxValue ); 
Logger.log(`Row ${row}: Checkbox checked.`); 
}); 
return selectedRows; 
} 
// Helper to get random subset of rows 
function getRandomSubset(arr, count) { 
return arr.sort(() => 0.5 - Math.random()).slice(0, count); }
// Process emails for the selected rows 
function processEmails(sheet, selectedRows, validationSpreadsheet) { const totalRows = sheet.getLastRow(); 
const emailRange = 
sheet.getRange(`${config.emailTextColorWhite}${config.startRow}:${config.email TextColorWhite}${totalRows}`); 
const subjectRange = 
sheet.getRange(`${config.subjectColumn}${config.startRow}:${config.subjectColu mn}${totalRows}`); 
const recipientRange = 
sheet.getRange(`${config.recipientNameColumn}${config.startRow}:${config.recip ientNameColumn}${totalRows}`); 
const emails = emailRange.getValues(); 
const subjects = subjectRange.getValues(); 
const recipients = recipientRange.getValues(); 
let emailsToProcess = []; 
selectedRows.forEach(row => { 
const email = emails[row - config.startRow][0]; 
const subject = subjects[row - config.startRow][0]; 
const recipient = recipients[row - config.startRow][0]; 
emailsToProcess.push({ email, subject, recipient, row }); 
}); 
if (emailsToProcess.length === 0) { 
Logger.log('No emails to process.'); 
return; 
} 
emailsToProcess.forEach((item) => { 
if (validateEmail(item.email, validationSpreadsheet)) { 
Logger.log(`Validation successful for ${item.email}. Proceeding to send email.`);
Utilities.sleep(config.throttleDelay); 
sendDraftEmail(item.email, item.subject, item.row, item.recipient); } else { 
Logger.log(`Validation failed for ${item.email}. Marking as failed.`); markAsFailed(item.row); 
Utilities.sleep(config.throttleDelay); 
} 
}); 
Logger.log('Finished processing all emails.'); 
} 
// Validate email by adding and removing as viewer to validation sheet function validateEmail(email, validationSpreadsheet) { 
try { 
validationSpreadsheet.addViewer(email); 
Logger.log(`Added ${email} as a viewer for validation.`); 
Utilities.sleep(config.throttleDelay); 
validationSpreadsheet.removeViewer(email); 
Logger.log(`Removed ${email} as a viewer after validation.`); 
return true; 
} catch (error) { 
Logger.log(`Failed to validate email: ${email}. Error: ${error.message}`); return false; 
} 
} 
// Ensure the validation folder and sheet exist (create if missing) function ensureValidationSheet() { 
const folder = ensureValidationFolder(); 
if (!folder) return null; 
const files = folder.getFilesByName(config.emailValidation.sheetValidate);
let validationSpreadsheet; 
if (!files.hasNext()) { 
validationSpreadsheet = 
SpreadsheetApp.create(config.emailValidation.sheetValidate); folder.addFile(DriveApp.getFileById(validationSpreadsheet.getId())); Logger.log(`Created new validation sheet: 
${config.emailValidation.sheetValidate}`); 
} else { 
validationSpreadsheet = SpreadsheetApp.openById(files.next().getId()); Logger.log(`Validation sheet '${config.emailValidation.sheetValidate}' already exists.`); 
} 
const tab = 
validationSpreadsheet.getSheetByName(config.emailValidation.tabToValidate); if (!tab) { 
validationSpreadsheet.insertSheet(config.emailValidation.tabToValidate); Logger.log(`Tab '${config.emailValidation.tabToValidate}' not found. Created new tab.`); 
} else { 
Logger.log(`Tab '${config.emailValidation.tabToValidate}' already exists.`); 
} 
return validationSpreadsheet; 
} 
// Ensure the validation folder exists in Google Drive (create if missing) function ensureValidationFolder() { 
let folder = 
DriveApp.getFoldersByName(config.emailValidation.folderDrivevalidate); if (!folder.hasNext()) { 
folder = DriveApp.createFolder(config.emailValidation.folderDrivevalidate); Logger.log(`Folder '${config.emailValidation.folderDrivevalidate}' not found. Created new folder.`);
} else { 
folder = folder.next(); 
Logger.log(`Folder '${config.emailValidation.folderDrivevalidate}' already exists.`); 
} 
return folder; 
} 
// Send email draft and mark as processed 
function sendDraftEmail(email, subject, row, recipient) { 
try { 
const drafts = GmailApp.getDrafts(); 
const matchingDraft = drafts.find(draft => draft.getMessage().getSubject() === subject); 
if (matchingDraft) { 
const draftMessage = matchingDraft.getMessage(); 
const uid = Math.floor(100000 + Math.random() * 900000); // Generate UID const finalSubject = `${draftMessage.getSubject()} - UID: ${uid}`; const personalizedBody = draftMessage.getBody().replace('{{Recipient}}', recipient); 
GmailApp.sendEmail(email, finalSubject, '', { htmlBody: personalizedBody }); 
Logger.log(`Sent email to ${email} with subject: ${finalSubject}`); 
// Call function to mark as processed 
markAsProcessed(row, finalSubject, uid); 
Utilities.sleep(config.throttleDelay); 
} else { 
Logger.log(`No matching draft found for subject: ${subject}`); markAsFailed(row); 
} 
} catch (error) { 
Logger.log(`Error sending email to ${email}: ${error.message}`);
markAsFailed(row); 
} 
} 
// Mark a row as processed and ensure UID is white 
function markAsProcessed(row, fullSubject, uid) { 
const sheet = getSheetByName(config.sheetName); 
const subjectRange = sheet.getRange(`${config.subjectColumn}${row}`); try { 
const existingText = subjectRange.getValue(); 
const uidText = `UID: ${uid}`; 
const fullText = `${existingText} - ${uidText}`; 
const richTextValue = SpreadsheetApp.newRichTextValue() 
.setText(fullText) 
.setTextStyle(0, existingText.length, 
SpreadsheetApp.newTextStyle().build()) // Keep original style .setTextStyle(existingText.length + 3, fullText.length, 
SpreadsheetApp.newTextStyle().setForegroundColor('#ffffff').build()) // UID in white 
.build(); 
subjectRange.setRichTextValue(richTextValue); 
sheet.getRange(`${config.statusColorColumns[0]}${row}:${config.statusColorColu mns[2]}${row}`).setFontColor(config.successColor); // Apply success color across A, B, C 
Logger.log(`Row ${row} processed and set to success color with UID ${uid} in white.`); 
} catch (error) { 
Logger.log(`Error marking row ${row} as processed: ${error.message}`); markAsFailed(row); 
}
} 
// Uncheck the selected checkboxes after processing 
function uncheckSelectedCheckboxes(sheet, selectedRows) { 
selectedRows.forEach(row => { 
sheet.getRange(`${config.checkboxColumn}${row}`).setValue(false); 
Logger.log(`Row ${row}: Checkbox unchecked.`); 
}); 
} 
// Mark a row as failed 
function markAsFailed(row) { 
const sheet = getSheetByName(config.sheetName); 
try { 
sheet.getRange(`${config.statusColorColumns[0]}${row}:${config.statusColorColu 
mns[2]}${row}`).setFontColor(config.failColor); 
Logger.log(`Row ${row} failed and marked with red color.`); 
} catch (error) { 
Logger.log(`Error marking row ${row} as failed: ${error.message}`); 
} 
} 
Deployment Function Type Start Time Duration Status Head autoCheckBoxConfig Menu Oct 17, 2024, 8:51:45 AM 42.714 s Completed
Cloud logs 
Oct 17, 2024, 8:51:46 AM 
Info 
Initializing script... 
Oct 17, 2024, 8:51:46 AM 
Info 
Starting process: clearing checkboxes and randomly selecting rows. Oct 17, 2024, 8:51:46 AM 
Info 
All checkboxes have been reset. 
Oct 17, 2024, 8:51:50 AM 
Info 
Randomly selected rows: 1510, 383, 9045, 403, 3301 Oct 17, 2024, 8:51:50 AM 
Info 
Row 1510: Checkbox checked. 
Oct 17, 2024, 8:51:50 AM 
Info 
Row 383: Checkbox checked. 
Oct 17, 2024, 8:51:50 AM 
Info 
Row 9045: Checkbox checked. 
Oct 17, 2024, 8:51:50 AM 
Info 
Row 403: Checkbox checked. 
Oct 17, 2024, 8:51:50 AM 
Info 
Row 3301: Checkbox checked. 
Oct 17, 2024, 8:51:50 AM 
Info 
Proceeding to validate and send emails... 
Oct 17, 2024, 8:51:50 AM 
Info
Info 
Validation successful for bellenbrook@cox.net. Proceeding to send email. 
Oct 17, 2024, 8:52:06 AM 
Info 
Sent email to bellenbrook@cox.net with subject: The Struggle is Real: Profiling, CRM, Job Board & Fees - A Linguist's Nightmare - UID: 510356 Oct 17, 2024, 8:52:06 AM 
Info 
Row 1510 processed and set to success color with UID 510356 in white. 
Oct 17, 2024, 8:52:08 AM 
Info 
Added alendelon42@gmail.com as a viewer for validation. 
Oct 17, 2024, 8:52:09 AM 
Info 
Removed alendelon42@gmail.com as a viewer after validation. 
Oct 17, 2024, 8:52:09 AM 
Info 
Validation successful for alendelon42@gmail.com. Proceeding to send email. 
Oct 17, 2024, 8:52:11 AM 
Info 
Sent email to alendelon42@gmail.com with subject: The Struggle is Real: Profiling, CRM, Job Board & Fees - A Linguist's Nightmare - UID: 796486 Oct 17, 2024, 8:52:11 AM 
Info 
Row 383 processed and set to success color with UID 796486 in white. 
Oct 17, 2024, 8:52:13 AM 
Info 
Added mbcrayton@gmail.com as a viewer for validation. 
Oct 17, 2024, 8:52:14 AM 
Info 
Removed mbcrayton@gmail.com as a viewer after validation. 
Oct 17, 2024, 8:52:14 AM 
Info 
Validation successful for mbcrayton@gmail.com. Proceeding to send email. 
Oct 17, 2024, 8:52:15 AM 
Info 
Sent email to mbcrayton@gmail.com with subject: The Struggle is Real: Profiling, CRM, Job Board & Fees - A Linguist's Nightmare - UID: 815962 Oct 17, 2024, 8:52:17 AM 
Info 
Row 9045 processed and set to success color with UID 815962 in white. 
Oct 17, 2024, 8:52:18 AM 
Info 
Added alexandriaburnell@gmail.com as a viewer for validation. 
Oct 17, 2024, 8:52:20 AM 
Info 
Removed alexandriaburnell@gmail.com as a viewer after validation. 
Oct 17, 2024, 8:52:20 AM 
Info 
Validation successful for alexandriaburnell@gmail.com. Proceeding to send email.
Oct 17, 2024, 8:52:21 AM 
Info 
Sent email to alexandriaburnell@gmail.com with subject: The Struggle is Real: Profiling, CRM, Job Board & Fees - A Linguist's Nightmare - UID: 926865 Oct 17, 2024, 8:52:21 AM 
Info 
Row 403 processed and set to success color with UID 926865 in white. 
Oct 17, 2024, 8:52:23 AM 
Info 
Added dcouvi3@lsu.edu as a viewer for validation. 
Oct 17, 2024, 8:52:24 AM 
Info 
Removed dcouvi3@lsu.edu as a viewer after validation. 
Oct 17, 2024, 8:52:24 AM 
Info 
Validation successful for dcouvi3@lsu.edu. Proceeding to send email. 
Oct 17, 2024, 8:52:26 AM 
Info 
Sent email to dcouvi3@lsu.edu with subject: The Struggle is Real: Profiling, CRM, Job Board & Fees - A Linguist's Nightmare - UID: 539231 Oct 17, 2024, 8:52:26 AM 
Info 
Row 3301 processed and set to success color with UID 539231 in white. 
Oct 17, 2024, 8:52:27 AM 
Info 
Finished processing all emails. 
Oct 17, 2024, 8:52:27 AM 
Info 
Row 1510: Checkbox unchecked. 
Oct 17, 2024, 8:52:27 AM 
Info 
Row 383: Checkbox unchecked. 
Oct 17, 2024, 8:52:27 AM 
Info 
Row 9045: Checkbox unchecked. 
Oct 17, 2024, 8:52:27 AM 
Info 
Row 403: Checkbox unchecked. 
Oct 17, 2024, 8:52:27 AM 
Info 
Row 3301: Checkbox unchecked.