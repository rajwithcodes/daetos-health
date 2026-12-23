
import { createRef, useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import Select from "./Select";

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

function renderSelect(props = {}) {
    return render(
        <Select
            aria-label="Department"
            options={OPTIONS}
            {...props}
        />
    );
}

function ControlledSelect() {
    const [value, setValue] = useState("orthopedics");

    return (
        <Select
            aria-label="Department"
            options={OPTIONS}
            value={value}
            onChange={(event) => setValue(event.target.value)}
        />
    );
}

function HookFormSelect({ onSubmit }) {
    const { register, handleSubmit } = useForm({
        defaultValues: {
            department: "orthopedics",
        },
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Select
                aria-label="Department"
                options={OPTIONS}
                {...register("department")}
            />

            <button type="submit">Submit</button>
        </form>
    );
}

describe("Select", () => {
    it("renders a native select element", () => {
        renderSelect();

        expect(
            screen.getByRole("combobox", {
                name: "Department",
            })
        ).toBeInTheDocument();
    });

    it("renders all supplied options", () => {
        renderSelect();

        expect(screen.getAllByRole("option")).toHaveLength(4);
    });

    it("renders without supplied options", () => {
        render(<Select aria-label="Department" />);

        expect(screen.getByRole("combobox")).toBeInTheDocument();
    });

    it("renders a disabled placeholder", () => {
        renderSelect({
            placeholder: "Select department",
        });

        const placeholder = screen.getByRole("option", {
            name: "Select department",
        });

        expect(placeholder).toBeDisabled();
        expect(screen.getByRole("combobox")).toHaveValue("");
    });

    it("supports defaultValue", () => {
        renderSelect({
            defaultValue: "radiology",
        });

        expect(screen.getByRole("combobox")).toHaveValue(
            "radiology"
        );
    });

    it("supports a controlled value", () => {
        renderSelect({
            value: "general",
            onChange: vi.fn(),
        });

        expect(screen.getByRole("combobox")).toHaveValue(
            "general"
        );
    });

    it("updates controlled state", async () => {
        const user = userEvent.setup();

        render(<ControlledSelect />);

        await user.selectOptions(
            screen.getByRole("combobox"),
            "radiology"
        );

        expect(screen.getByRole("combobox")).toHaveValue(
            "radiology"
        );
    });

    it("updates uncontrolled state", async () => {
        const user = userEvent.setup();

        renderSelect();

        await user.selectOptions(
            screen.getByRole("combobox"),
            "general"
        );

        expect(screen.getByRole("combobox")).toHaveValue(
            "general"
        );
    });

    it("invokes the consumer change handler", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        renderSelect({ onChange });

        await user.selectOptions(
            screen.getByRole("combobox"),
            "radiology"
        );

        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("does not select disabled options", async () => {
        const user = userEvent.setup();

        renderSelect({
            defaultValue: "orthopedics",
        });

        await user.selectOptions(
            screen.getByRole("combobox"),
            "unavailable"
        );

        expect(screen.getByRole("combobox")).toHaveValue(
            "orthopedics"
        );
    });

    it("supports disabled state", () => {
        renderSelect({ disabled: true });

        expect(screen.getByRole("combobox")).toBeDisabled();
    });

    it("inherits disabled state from a fieldset", () => {
        render(
            <fieldset disabled>
                <Select
                    aria-label="Department"
                    options={OPTIONS}
                />
            </fieldset>
        );

        expect(screen.getByRole("combobox")).toBeDisabled();
    });

    it("does not invoke onChange when disabled", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        renderSelect({
            disabled: true,
            onChange,
        });

        await user.selectOptions(
            screen.getByRole("combobox"),
            "general"
        );

        expect(onChange).not.toHaveBeenCalled();
    });

    it("supports required validation", () => {
        renderSelect({
            required: true,
            placeholder: "Select department",
        });

        const select = screen.getByRole("combobox");

        expect(select).toBeRequired();
        expect(select).toBeInvalid();
    });

    it("becomes valid after selecting an option", async () => {
        const user = userEvent.setup();

        renderSelect({
            required: true,
            placeholder: "Select department",
        });

        const select = screen.getByRole("combobox");

        await user.selectOptions(select, "general");

        expect(select).toBeValid();
    });

    it("exposes invalid state", () => {
        renderSelect({ invalid: true });

        expect(screen.getByRole("combobox")).toHaveAttribute(
            "aria-invalid",
            "true"
        );
    });

    it("preserves explicit aria-invalid", () => {
        renderSelect({
            "aria-invalid": "grammar",
        });

        expect(screen.getByRole("combobox")).toHaveAttribute(
            "aria-invalid",
            "grammar"
        );
    });

    it("prioritizes invalid prop", () => {
        renderSelect({
            invalid: true,
            "aria-invalid": false,
        });

        expect(screen.getByRole("combobox")).toHaveAttribute(
            "aria-invalid",
            "true"
        );
    });

    it("supports accessible error descriptions", () => {
        render(
            <>
                <Select
                    aria-label="Department"
                    aria-describedby="department-error"
                    options={OPTIONS}
                    invalid
                />

                <p id="department-error">
                    Department is required.
                </p>
            </>
        );

        expect(
            screen.getByRole("combobox")
        ).toHaveAccessibleDescription("Department is required.");
    });

    it.each(["sm", "md", "lg", "xl"])(
        "supports size %s",
        (size) => {
            renderSelect({ size });

            expect(
                screen.getByRole("combobox").parentElement
            ).toHaveClass(`dh-select--${size}`);
        }
    );

    it("falls back to medium size", () => {
        renderSelect({ size: "unknown" });

        expect(
            screen.getByRole("combobox").parentElement
        ).toHaveClass("dh-select--md");
    });

    it("uses full width by default", () => {
        renderSelect();

        expect(
            screen.getByRole("combobox").parentElement
        ).toHaveClass("dh-select--full-width");
    });

    it("supports non-full-width mode", () => {
        renderSelect({ fullWidth: false });

        expect(
            screen.getByRole("combobox").parentElement
        ).not.toHaveClass("dh-select--full-width");
    });

    it("supports custom classes", () => {
        renderSelect({ className: "custom-select" });

        expect(
            screen.getByRole("combobox").parentElement
        ).toHaveClass("custom-select");
    });

    it("forwards native attributes", () => {
        renderSelect({
            id: "department",
            name: "department",
            title: "Choose department",
        });

        const select = screen.getByRole("combobox");

        expect(select).toHaveAttribute("id", "department");
        expect(select).toHaveAttribute("name", "department");
        expect(select).toHaveAttribute(
            "title",
            "Choose department"
        );
    });

    it("supports grouped options", () => {
        render(
            <Select aria-label="Service">
                <optgroup label="Clinical">
                    <option value="consultation">
                        Consultation
                    </option>
                </optgroup>
            </Select>
        );

        expect(
            screen.getByRole("group", { name: "Clinical" })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("option", {
                name: "Consultation",
            })
        ).toBeInTheDocument();
    });

    it("forwards the native select ref", () => {
        const ref = createRef();

        renderSelect({ ref });

        expect(ref.current).toBe(
            screen.getByRole("combobox")
        );
    });

    it("supports keyboard focus", async () => {
        const user = userEvent.setup();

        renderSelect();

        await user.tab();

        expect(screen.getByRole("combobox")).toHaveFocus();
    });

    it("skips disabled select during keyboard navigation", async () => {
        const user = userEvent.setup();

        render(
            <>
                <Select
                    aria-label="Department"
                    disabled
                    options={OPTIONS}
                />

                <button>Next</button>
            </>
        );

        await user.tab();

        expect(screen.getByRole("button")).toHaveFocus();
    });

    it("includes its value in FormData", () => {
        render(
            <form aria-label="Department form">
                <Select
                    aria-label="Department"
                    name="department"
                    defaultValue="radiology"
                    options={OPTIONS}
                />
            </form>
        );

        const data = new FormData(
            screen.getByRole("form")
        );

        expect(data.get("department")).toBe("radiology");
    });

    it("excludes disabled values from FormData", () => {
        render(
            <form aria-label="Department form">
                <Select
                    aria-label="Department"
                    name="department"
                    disabled
                    options={OPTIONS}
                />
            </form>
        );

        expect(
            new FormData(screen.getByRole("form")).has(
                "department"
            )
        ).toBe(false);
    });

    it("restores default value on native form reset", async () => {
        const user = userEvent.setup();

        render(
            <form>
                <Select
                    aria-label="Department"
                    defaultValue="orthopedics"
                    options={OPTIONS}
                />

                <button type="reset">Reset</button>
            </form>
        );

        const select = screen.getByRole("combobox");

        await user.selectOptions(select, "general");
        await user.click(screen.getByRole("button"));

        expect(select).toHaveValue("orthopedics");
    });

    it("integrates with React Hook Form", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<HookFormSelect onSubmit={onSubmit} />);

        await user.selectOptions(
            screen.getByRole("combobox"),
            "radiology"
        );

        await user.click(
            screen.getByRole("button", { name: "Submit" })
        );

        expect(onSubmit).toHaveBeenCalledWith(
            { department: "radiology" },
            expect.anything()
        );
    });
});
