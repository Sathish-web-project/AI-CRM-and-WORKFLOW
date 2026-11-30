import { z } from 'zod';
export var LeadStatus;
(function (LeadStatus) {
    LeadStatus["NEW"] = "NEW";
    LeadStatus["CONTACTED"] = "CONTACTED";
    LeadStatus["QUALIFIED"] = "QUALIFIED";
    LeadStatus["PROPOSAL"] = "PROPOSAL";
    LeadStatus["NEGOTIATION"] = "NEGOTIATION";
    LeadStatus["WON"] = "WON";
    LeadStatus["LOST"] = "LOST";
})(LeadStatus || (LeadStatus = {}));
export const leadSchema = z.object({
    body: z.object({
        firstName: z.string().min(1),
        lastName: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        source: z.string().optional(),
        status: z.nativeEnum(LeadStatus).optional(),
        score: z.number().min(0).max(100).optional(),
        notes: z.string().optional(),
        assigneeId: z.string().optional()
    })
});
const payload = {
    firstName: "Sathishkumar",
    lastName: "A",
    email: "sathishkumar978981@gmail.com",
    phone: "9789812407",
    company: "",
    value: 50000,
    status: "NEW",
    score: 85,
    source: "Manual",
    projectType: "Static Websites",
    message: "hiii"
};
const res = leadSchema.safeParse({ body: payload });
if (!res.success) {
    console.log(res.error);
}
else {
    console.log("Valid!");
}
