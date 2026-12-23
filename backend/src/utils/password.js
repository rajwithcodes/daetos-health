const bcrypt = require("bcryptjs");

const SALT_ROUNDS = 12;

// Precomputed dummy hash used to mitigate
// timing-based user enumeration attacks.
const DUMMY_PASSWORD_HASH =
    "$2b$12$wH4jUuerIDNObsl5f.ndxe2vR0Cx8pTXh8SOYrwsBvUwVoE8ng7Hy";

const hashPassword = async (password) => {
    return bcrypt.hash(password, SALT_ROUNDS);
};

const comparePassword = async (password, hashedPassword) => {
    return bcrypt.compare(password, hashedPassword);
};

module.exports = {
    hashPassword,
    comparePassword,
    DUMMY_PASSWORD_HASH,
};