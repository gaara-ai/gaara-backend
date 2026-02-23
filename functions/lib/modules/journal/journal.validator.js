"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listJournalSchema = exports.createJournalSchema = void 0;
exports.validateCreateJournal = validateCreateJournal;
exports.validateListJournal = validateListJournal;
const zod_1 = require("zod");
exports.createJournalSchema = zod_1.z.object({
    text: zod_1.z
        .string()
        .min(10, "Journal text must be at least 10 characters")
        .max(10000, "Journal text cannot exceed 10,000 characters")
        .trim(),
    title: zod_1.z.string().min(1).max(200).trim().optional(),
    tags: zod_1.z.array(zod_1.z.string().max(50).trim()).max(20).optional(),
});
exports.listJournalSchema = zod_1.z.object({
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
    cursor: zod_1.z.string().optional(),
    tag: zod_1.z.string().optional(),
});
function validateCreateJournal(data) {
    return exports.createJournalSchema.parse(data);
}
function validateListJournal(data) {
    return exports.listJournalSchema.parse(data);
}
//# sourceMappingURL=journal.validator.js.map