
const patientService = require("./patient.service");

const {
    patientRegistrationSchema,
    patientSearchSchema,
    patientUpdateSchema,
    patientStatusSchema,
} = require("./patient.validation");

// Register new patient
const registerPatient = async (req, res) => {
    try {
        const validation = patientRegistrationSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient information",
                errors: validation.error.flatten().fieldErrors,
            });
        }

        const { hospitalId } = req.params;
        const { tenantId } = req.auth;

        if (!hospitalId) {
            return res.status(400).json({
                success: false,
                message: "Hospital ID is required",
            });
        }

        const patient = await patientService.registerPatient({
            tenantId,
            hospitalId,
            userId: req.auth.userId,
            ipAddress: req.ip,
            patientData: validation.data,
        });

        return res.status(201).json({
            success: true,
            message: "Patient registered successfully",
            data: { patient },
        });

    } catch (error) {
        console.error("Patient registration error:", error);

        if (error.message === "Hospital not found or inactive") {
            return res.status(404).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to register patient",
        });
    }
};

// Get patients with search and pagination
const getPatients = async (req, res) => {
    try {
        const validation = patientSearchSchema.safeParse(req.query);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid query parameters",
                errors: validation.error.flatten().fieldErrors,
            });
        }

        const { hospitalId } = req.params;
        const { tenantId } = req.auth;

        if (!hospitalId) {
            return res.status(400).json({
                success: false,
                message: "Hospital ID is required",
            });
        }

        const result = await patientService.getPatients({
            tenantId,
            query: validation.data.q || "",
            page: validation.data.page,
            limit: validation.data.limit,
        });

        return res.status(200).json({
            success: true,
            data: result,
        });

    } catch (error) {
        console.error("Get patients error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve patients",
        });
    }
};
// Get patient details by ID
const getPatientById = async (req, res) => {
    try {
        const { hospitalId, patientId } = req.params;
        const { tenantId } = req.auth;

        if (!hospitalId || !patientId) {
            return res.status(400).json({
                success: false,
                message: "Hospital ID and Patient ID are required",
            });
        }

        const patient = await patientService.getPatientById({
            tenantId,
            patientId,
        });

        return res.status(200).json({
            success: true,
            data: { patient },
        });

    } catch (error) {
        console.error("Get patient details error:", error);

        if (error.message === "Patient not found") {
            return res.status(404).json({
                success: false,
                message: "Patient not found",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve patient details",
        });
    }
};
// Update patient details
const updatePatient = async (req, res) => {
    try {
        const validation = patientUpdateSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient information",
                errors: validation.error.flatten().fieldErrors,
            });
        }

        if (Object.keys(validation.data).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required for update",
            });
        }

        const { hospitalId, patientId } = req.params;
        const { tenantId } = req.auth;

        if (!hospitalId || !patientId) {
            return res.status(400).json({
                success: false,
                message: "Hospital ID and Patient ID are required",
            });
        }

        const patient = await patientService.updatePatient({
            tenantId,
            hospitalId,
            patientId,
            userId: req.auth.userId,
            ipAddress: req.ip,
            patientData: validation.data,
        });

        return res.status(200).json({
            success: true,
            message: "Patient updated successfully",
            data: { patient },
        });

    } catch (error) {
        console.error("Patient update error:", error);

        if (error.message === "Patient not found") {
            return res.status(404).json({
                success: false,
                message: "Patient not found",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update patient",
        });
    }
};

// Update patient status
const updatePatientStatus = async (req, res) => {
    try {
        const validation = patientStatusSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient status",
                errors: validation.error.flatten().fieldErrors,
            });
        }

        const { hospitalId, patientId } = req.params;
        const { tenantId } = req.auth;

        if (!hospitalId || !patientId) {
            return res.status(400).json({
                success: false,
                message: "Hospital ID and Patient ID are required",
            });
        }

        const patient = await patientService.updatePatientStatus({
            tenantId,
            hospitalId,
            patientId,
            userId: req.auth.userId,
            ipAddress: req.ip,
            status: validation.data.status,
        });

        return res.status(200).json({
            success: true,
            message: "Patient status updated successfully",
            data: { patient },
        });

    } catch (error) {
        console.error("Patient status update error:", error);

        if (error.message === "Patient not found") {
            return res.status(404).json({
                success: false,
                message: "Patient not found",
            });
        }
        if (error.message === "Merged patient status cannot be changed") {
            return res.status(409).json({
                success: false,
                message: "Merged patient status cannot be changed",
            });
        }

        if (error.message === "Patient status changed concurrently") {
            return res.status(409).json({
                success: false,
                message: "Patient status has changed. Refresh and try again.",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update patient status",
        });
    }
};

module.exports = {
    registerPatient,
    getPatients,
    getPatientById,
    updatePatient,
    updatePatientStatus,
};