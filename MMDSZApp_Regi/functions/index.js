const eventAdmin = require('./event-admin');

exports.deleteEventDay = eventAdmin.deleteEventDay;
exports.deleteEventEdition = eventAdmin.deleteEventEdition;
exports.registerFebrutalisTeam = eventAdmin.registerFebrutalisTeam;
exports.joinFebrutalisTeam = eventAdmin.joinFebrutalisTeam;
exports.publishNotification = eventAdmin.publishNotification;
exports.backfillNotificationDefaults = eventAdmin.backfillNotificationDefaults;
exports.listFebrutalisRegistrations = eventAdmin.listFebrutalisRegistrations;
exports.submitStudentVerification = eventAdmin.submitStudentVerification;
