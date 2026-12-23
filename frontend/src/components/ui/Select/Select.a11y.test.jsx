
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Select from "./Select";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility";

const OPTIONS = [
    { value: "orthopedics", label: "Orthopedics" },
    { value: "general", label: "General Medicine" },
    { value: "radiology", label: "Radiology" },
    {
        value: "unavailable",
        label: "Unavailable",
        disabled: true,
    },
];

describe("Select accessibility", () => {
    it("has no violations with an associated label", async () => {
        const { container } = render(
            <>
                <label htmlFor="department">
                    Department
                </label>

                <Select
                    id="department"
                    name="department"
                    options={OPTIONS}
                />
            </>
        );

        expect(
            screen.getByRole("combobox", {
                name: "Department",
            })
        ).toBeInTheDocument();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations with aria-label", async () => {
        const { container } = render(
            <Select
                aria-label="Department"
                options={OPTIONS}
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("supports aria-labelledby", async () => {
        const { container } = render(
            <>
                <span id="department-label">
                    Department
                </span>

                <Select
                    aria-labelledby="department-label"
                    options={OPTIONS}
                />
            </>
        );

        expect(
            screen.getByRole("combobox")
        ).toHaveAccessibleName("Department");

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations with a placeholder", async () => {
        const { container } = render(
            <Select
                aria-label="Department"
                placeholder="Select department"
                options={OPTIONS}
            />
        );

        expect(
            screen.getByRole("combobox")
        ).toHaveValue("");

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in required state", async () => {
        const { container } = render(
            <Select
                aria-label="Department"
                placeholder="Select department"
                options={OPTIONS}
                required
            />
        );

        expect(
            screen.getByRole("combobox")
        ).toBeRequired();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in disabled state", async () => {
        const { container } = render(
            <Select
                aria-label="Department"
                options={OPTIONS}
                disabled
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in invalid state with error description", async () => {
        const { container } = render(
            <>
                <Select
                    aria-label="Department"
                    options={OPTIONS}
                    placeholder="Select department"
                    invalid
                    aria-describedby="department-error"
                />

                <p id="department-error">
                    Department is required.
                </p>
            </>
        );

        const select = screen.getByRole("combobox");

        expect(select).toHaveAttribute(
            "aria-invalid",
            "true"
        );

        expect(select).toHaveAccessibleDescription(
            "Department is required."
        );

        await expectNoAccessibilityViolations(container);
    });

    it("supports accessible helper text", async () => {
        const { container } = render(
            <>
                <Select
                    aria-label="Department"
                    options={OPTIONS}
                    aria-describedby="department-hint"
                />

                <p id="department-hint">
                    Choose the patient's department.
                </p>
            </>
        );

        expect(
            screen.getByRole("combobox")
        ).toHaveAccessibleDescription(
            "Choose the patient's department."
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations with grouped options", async () => {
        const { container } = render(
            <Select aria-label="Hospital service">
                <optgroup label="Clinical">
                    <option value="consultation">
                        Consultation
                    </option>
                </optgroup>

                <optgroup label="Diagnostics">
                    <option value="xray">
                        X-Ray
                    </option>
                </optgroup>
            </Select>
        );

        await expectNoAccessibilityViolations(container);
    });

    it.each(["sm", "md", "lg", "xl"])(
        "has no violations at size %s",
        async (size) => {
            const { container } = render(
                <Select
                    aria-label="Department"
                    options={OPTIONS}
                    size={size}
                />
            );

            await expectNoAccessibilityViolations(
                container
            );
        }
    );

    it("has no violations after user selection", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <Select
                aria-label="Department"
                options={OPTIONS}
                placeholder="Select department"
            />
        );

        await user.selectOptions(
            screen.getByRole("combobox"),
            "radiology"
        );

        expect(
            screen.getByRole("combobox")
        ).toHaveValue("radiology");

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in controlled mode", async () => {
        const { container } = render(
            <Select
                aria-label="Department"
                options={OPTIONS}
                value="general"
                onChange={vi.fn()}
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations inside a disabled fieldset", async () => {
        const { container } = render(
            <fieldset disabled>
                <legend>Patient department</legend>

                <Select
                    aria-label="Department"
                    options={OPTIONS}
                />
            </fieldset>
        );

        await expectNoAccessibilityViolations(container);
    });
});
