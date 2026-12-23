
import { describe, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LockKeyhole } from "lucide-react";

import PasswordInput from "./index.js";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility.js";

describe("PasswordInput — automated accessibility", () => {
    it.each(["sm", "md", "lg", "xl"])(
        "has no detected violations for the %s size",
        async (size) => {
            const { container } = render(
                <PasswordInput
                    size={size}
                    aria-label="Password"
                />
            );

            await expectNoAccessibilityViolations(container);
        }
    );

    it("has no detected violations with an associated label", async () => {
        const { container } = render(
            <>
                <label htmlFor="login-password">
                    Password
                </label>

                <PasswordInput id="login-password" />
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while disabled", async () => {
        const { container } = render(
            <PasswordInput
                disabled
                aria-label="Password"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while read-only", async () => {
        const { container } = render(
            <PasswordInput
                readOnly
                aria-label="Password"
                defaultValue="FictionalDemo123"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while required", async () => {
        const { container } = render(
            <PasswordInput
                required
                aria-label="Password"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations with an associated error", async () => {
        const { container } = render(
            <>
                <label htmlFor="invalid-password">
                    Password
                </label>

                <PasswordInput
                    id="invalid-password"
                    invalid
                    aria-describedby="password-error"
                />

                <p id="password-error">
                    Password is required.
                </p>
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations with a decorative icon", async () => {
        const { container } = render(
            <PasswordInput
                aria-label="Password"
                leftIcon={<LockKeyhole />}
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while the password is revealed", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <PasswordInput
                aria-label="Password"
                defaultValue="FictionalDemo123"
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Show password",
            })
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations after hiding a revealed password", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <PasswordInput
                aria-label="Password"
                defaultValue="FictionalDemo123"
            />
        );

        await user.click(
            screen.getByRole("button", {
                name: "Show password",
            })
        );

        await user.click(
            screen.getByRole("button", {
                name: "Hide password",
            })
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations with multiple password fields", async () => {
        const { container } = render(
            <>
                <PasswordInput
                    aria-label="New password"
                    autoComplete="new-password"
                />

                <PasswordInput
                    aria-label="Confirm password"
                    autoComplete="new-password"
                />
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations inside a login form", async () => {
        const { container } = render(
            <form aria-label="Hospital staff login">
                <label htmlFor="staff-password">
                    Password
                </label>

                <PasswordInput
                    id="staff-password"
                    name="password"
                    required
                />

                <button type="submit">
                    Sign in
                </button>
            </form>
        );

        await expectNoAccessibilityViolations(container);
    });
});
