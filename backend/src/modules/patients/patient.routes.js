
const express = require("express");
const router = express.Router();

const patientController = require("./patient.controller");
const authenticate = require("../../middleware/authenticate");
const authorize = require("../../middleware/authorize");

// Register new patient
router.post(
    "/hospitals/:hospitalId/patients",
    authenticate,
    authorize("patients.create"),
    patientController.registerPatient
);

// Get patients with search and pagination
router.get(
    "/hospitals/:hospitalId/patients",
    authenticate,
    authorize("patients.view"),
    patientController.getPatients
);
// Get patient details by ID
router.get(
    "/hospitals/:hospitalId/patients/:patientId",
    authenticate,
    authorize("patients.view"),
    patientController.getPatientById
);
// Update patient details
router.patch(
    "/hospitals/:hospitalId/patients/:patientId",
    authenticate,
    authorize("patients.update"),
    patientController.updatePatient
);
// Update patient status
router.patch(
    "/hospitals/:hospitalId/patients/:patientId/status",
    authenticate,
    authorize("patients.update"),
    patientController.updatePatientStatus
);

module.exports = router;
