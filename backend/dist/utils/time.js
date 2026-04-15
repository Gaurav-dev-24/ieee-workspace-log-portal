"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatDurationLabel = exports.formatIstTime = exports.formatIstDateTime = exports.getNow = exports.IST_TIMEZONE = void 0;
const date_fns_tz_1 = require("date-fns-tz");
exports.IST_TIMEZONE = "Asia/Kolkata";
const getNow = () => new Date();
exports.getNow = getNow;
const formatIstDateTime = (date) => (0, date_fns_tz_1.formatInTimeZone)(date, exports.IST_TIMEZONE, "yyyy-MM-dd HH:mm:ss");
exports.formatIstDateTime = formatIstDateTime;
const formatIstTime = (date) => (0, date_fns_tz_1.formatInTimeZone)(date, exports.IST_TIMEZONE, "HH:mm:ss");
exports.formatIstTime = formatIstTime;
const formatDurationLabel = (durationMinutes) => {
    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    if (hours && minutes) {
        return `${hours}h ${minutes}m`;
    }
    if (hours) {
        return `${hours}h`;
    }
    return `${minutes}m`;
};
exports.formatDurationLabel = formatDurationLabel;
