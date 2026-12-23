const express = require("express");
const router = express.Router();

const authRoutes = require("../modules/auth/auth.routes");
const patientRoutes = require("../modules/patients/patient.routes");

router.use("/auth", authRoutes);
router.use("/", patientRoutes);

module.exports = router;