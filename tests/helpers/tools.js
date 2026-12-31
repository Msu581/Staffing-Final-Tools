// The five tools on Page 2 and the SHA-256 of the file each one was supplied as.
module.exports = [
  { n: 1, key: 'staffingTrChecker', mirage: 'stf1', dir: 'apps/staffing-tr-marksheet-checker', name: 'TR-Marksheet Checker', sha: '3a23f287756cb2edde4898ff18d4f7464752ead0df1131740fc1aa175d6677c5' },
  // this file came with the Page 1 toolbar line already in it; that line is replaced, not added
  { n: 2, key: 'staffingWhiteQr', mirage: 'stf2', dir: 'apps/staffing-white-vs-original-qr', name: 'White vs Original + QR Check', hadBar: '<script src="../../portal-bar.js"></script>', sha: '0c775c870fd7ed69f4f61978440217c7c188ff119fc168cb22a53dc78e29c9b1' },
  { n: 3, key: 'staffingNotice', mirage: 'stf3', dir: 'apps/staffing-notice-tool', name: 'Notice Tool for Staffing', sha: 'a3cefd4fbadee85e57e95f56dba841919e8e8244cf479cf578590232435817f8' },
  { n: 4, key: 'staffingJury', mirage: 'stf4', dir: 'apps/staffing-jury-attendance', name: 'Jury / Attendance Tool', sha: '587b69059b4a00e0d06250d29fbd803d5ba4b46a65ad7a30983ead610f6dd36a' },
  { n: 5, key: 'staffingNad', mirage: 'stf5', dir: 'apps/staffing-nad-converter', name: 'NAD Converter', sha: '4bb8fdaaa57b867f132d5e76097093b734f4553b1e727c670c82f8d2354e182f' },
];
