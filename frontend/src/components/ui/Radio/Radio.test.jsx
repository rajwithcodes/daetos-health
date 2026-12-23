
import { createRef, useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import Radio from "./Radio";

function renderRadio(props = {}) {
    return render(
        <Radio
            label="Walk-in"
            name="appointment"
            value="walk-in"
            {...props}
        />
    );
}

function RadioGroup() {
    return (
        <fieldset>
            <legend>Appointment type</legend>

            <Radio
                label="Walk-in"
                name="appointment"
                value="walk-in"
                defaultChecked
            />

            <Radio
                label="Scheduled"
                name="appointment"
                value="scheduled"
            />

            <Radio
                label="Unavailable"
                name="appointment"
                value="unavailable"
                disabled
            />
        </fieldset>
    );
}

function ControlledRadioGroup() {
    const [value, setValue] = useState("walk-in");

    return (
        <>
            {["walk-in", "scheduled"].map((option) => (
                <Radio
                    key={option}
                    label={option}
                    name="appointment"
                    value={option}
                    checked={value === option}
                    onChange={(event) => {
                        setValue(event.target.value);
                    }}
                />
            ))}
        </>
    );
}

function HookFormRadio({ onSubmit }) {
    const { register, handleSubmit } = useForm({
        defaultValues: {
            appointment: "walk-in",
        },
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Radio
                label="Walk-in"
                value="walk-in"
                {...register("appointment")}
            />

            <Radio
                label="Scheduled"
                value="scheduled"
                {...register("appointment")}
            />

            <button type="submit">Submit</button>
        </form>
    );
}

describe("Radio", () => {
    it("renders a native radio", () => {
        renderRadio();

        expect(
            screen.getByRole("radio", { name: "Walk-in" })
        ).toBeInTheDocument();
    });

    it("is unchecked by default", () => {
        renderRadio();

        expect(screen.getByRole("radio")).not.toBeChecked();
    });

    it("supports defaultChecked", () => {
        renderRadio({ defaultChecked: true });

        expect(screen.getByRole("radio")).toBeChecked();
    });

    it("supports controlled checked state", () => {
        renderRadio({
            checked: true,
            onChange: vi.fn(),
        });

        expect(screen.getByRole("radio")).toBeChecked();
    });

    it("updates uncontrolled state", async () => {
        const user = userEvent.setup();

        renderRadio();

        await user.click(screen.getByRole("radio"));

        expect(screen.getByRole("radio")).toBeChecked();
    });

    it("updates controlled group state", async () => {
        const user = userEvent.setup();

        render(<ControlledRadioGroup />);

        await user.click(
            screen.getByRole("radio", { name: "scheduled" })
        );

        expect(
            screen.getByRole("radio", { name: "scheduled" })
        ).toBeChecked();

        expect(
            screen.getByRole("radio", { name: "walk-in" })
        ).not.toBeChecked();
    });

    it("enforces mutual exclusion within a group", async () => {
        const user = userEvent.setup();

        render(<RadioGroup />);

        await user.click(
            screen.getByRole("radio", { name: "Scheduled" })
        );

        expect(
            screen.getByRole("radio", { name: "Scheduled" })
        ).toBeChecked();

        expect(
            screen.getByRole("radio", { name: "Walk-in" })
        ).not.toBeChecked();
    });

    it("keeps different radio groups independent", async () => {
        const user = userEvent.setup();

        render(
            <>
                <Radio label="First" name="first" defaultChecked />
                <Radio label="Second" name="second" />
            </>
        );

        await user.click(
            screen.getByRole("radio", { name: "Second" })
        );

        expect(
            screen.getByRole("radio", { name: "First" })
        ).toBeChecked();

        expect(
            screen.getByRole("radio", { name: "Second" })
        ).toBeChecked();
    });

    it("does not uncheck an already selected radio on click", async () => {
        const user = userEvent.setup();

        renderRadio({ defaultChecked: true });

        await user.click(screen.getByRole("radio"));

        expect(screen.getByRole("radio")).toBeChecked();
    });

    it("invokes onChange on selection", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        renderRadio({ onChange });

        await user.click(screen.getByRole("radio"));

        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("supports label interaction", async () => {
        const user = userEvent.setup();

        renderRadio();

        await user.click(screen.getByText("Walk-in"));

        expect(screen.getByRole("radio")).toBeChecked();
    });

    it("generates unique IDs", () => {
        render(
            <>
                <Radio label="First" />
                <Radio label="Second" />
            </>
        );

        const [first, second] = screen.getAllByRole("radio");

        expect(first.id).not.toBe("");
        expect(second.id).not.toBe("");
        expect(first.id).not.toBe(second.id);
    });

    it("supports explicit IDs", () => {
        renderRadio({ id: "appointment-radio" });

        expect(screen.getByRole("radio")).toHaveAttribute(
            "id",
            "appointment-radio"
        );
    });

    it("supports accessible names without visible labels", () => {
        render(<Radio aria-label="Select appointment" />);

        expect(
            screen.getByRole("radio", {
                name: "Select appointment",
            })
        ).toBeInTheDocument();
    });

    it("supports disabled state", () => {
        renderRadio({ disabled: true });

        expect(screen.getByRole("radio")).toBeDisabled();
    });

    it("inherits disabled fieldset state", () => {
        render(
            <fieldset disabled>
                <Radio label="Walk-in" />
            </fieldset>
        );

        expect(screen.getByRole("radio")).toBeDisabled();
    });

    it("does not select disabled radio options", async () => {
        const user = userEvent.setup();

        render(<RadioGroup />);

        await user.click(
            screen.getByRole("radio", { name: "Unavailable" })
        );

        expect(
            screen.getByRole("radio", { name: "Unavailable" })
        ).not.toBeChecked();

        expect(
            screen.getByRole("radio", { name: "Walk-in" })
        ).toBeChecked();
    });

    it("does not invoke onChange when disabled", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        renderRadio({ disabled: true, onChange });

        await user.click(screen.getByRole("radio"));

        expect(onChange).not.toHaveBeenCalled();
    });

    it("supports required validation", () => {
        renderRadio({ required: true });

        const radio = screen.getByRole("radio");

        expect(radio).toBeRequired();
        expect(radio).toBeInvalid();
    });

    it("becomes valid after selection", async () => {
        const user = userEvent.setup();

        renderRadio({ required: true });

        await user.click(screen.getByRole("radio"));

        expect(screen.getByRole("radio")).toBeValid();
    });

    it("exposes invalid state", () => {
        renderRadio({ invalid: true });

        expect(screen.getByRole("radio")).toHaveAttribute(
            "aria-invalid",
            "true"
        );
    });

    it("preserves explicit aria-invalid", () => {
        renderRadio({
            "aria-invalid": "grammar",
        });

        expect(screen.getByRole("radio")).toHaveAttribute(
            "aria-invalid",
            "grammar"
        );
    });

    it("prioritizes invalid prop", () => {
        renderRadio({
            invalid: true,
            "aria-invalid": false,
        });

        expect(screen.getByRole("radio")).toHaveAttribute(
            "aria-invalid",
            "true"
        );
    });

    it("supports accessible error descriptions", () => {
        render(
            <>
                <Radio
                    label="Walk-in"
                    invalid
                    aria-describedby="radio-error"
                />

                <p id="radio-error">Select appointment type.</p>
            </>
        );

        expect(
            screen.getByRole("radio")
        ).toHaveAccessibleDescription(
            "Select appointment type."
        );
    });

    it.each(["sm", "md", "lg"])(
        "supports size %s",
        (size) => {
            renderRadio({ size });

            expect(
                screen.getByRole("radio").closest("label")
            ).toHaveClass(`dh-radio--${size}`);
        }
    );

    it("falls back to medium size", () => {
        renderRadio({ size: "unknown" });

        expect(
            screen.getByRole("radio").closest("label")
        ).toHaveClass("dh-radio--md");
    });

    it("supports custom classes", () => {
        renderRadio({ className: "custom-radio" });

        expect(
            screen.getByRole("radio").closest("label")
        ).toHaveClass("custom-radio");
    });

    it("forwards native input ref", () => {
        const ref = createRef();

        renderRadio({ ref });

        expect(ref.current).toBe(screen.getByRole("radio"));
    });

    it("forwards native name and value attributes", () => {
        renderRadio();

        expect(screen.getByRole("radio")).toHaveAttribute(
            "name",
            "appointment"
        );

        expect(screen.getByRole("radio")).toHaveAttribute(
            "value",
            "walk-in"
        );
    });

    it("supports fieldset group semantics", () => {
        render(<RadioGroup />);

        expect(
            screen.getByRole("group", {
                name: "Appointment type",
            })
        ).toBeInTheDocument();
    });

    it("supports keyboard focus", async () => {
        const user = userEvent.setup();

        renderRadio();

        await user.tab();

        expect(screen.getByRole("radio")).toHaveFocus();
    });

    it("supports Space keyboard selection", async () => {
        const user = userEvent.setup();

        renderRadio();

        await user.tab();
        await user.keyboard(" ");

        expect(screen.getByRole("radio")).toBeChecked();
    });

    it("supports arrow-key group navigation", async () => {
        const user = userEvent.setup();

        render(<RadioGroup />);

        await user.tab();
        await user.keyboard("{ArrowRight}");

        expect(
            screen.getByRole("radio", { name: "Scheduled" })
        ).toBeChecked();
    });

    it("skips disabled radio during tab navigation", async () => {
        const user = userEvent.setup();

        render(
            <>
                <Radio label="Disabled" disabled />
                <button>Next</button>
            </>
        );

        await user.tab();

        expect(screen.getByRole("button")).toHaveFocus();
    });

    it("includes only selected radio value in FormData", () => {
        render(
            <form aria-label="Appointment form">
                <RadioGroup />
            </form>
        );

        const data = new FormData(screen.getByRole("form"));

        expect(data.getAll("appointment")).toEqual([
            "walk-in",
        ]);
    });

    it("excludes disabled selected radio from FormData", () => {
        render(
            <form aria-label="Appointment form">
                <Radio
                    label="Walk-in"
                    name="appointment"
                    value="walk-in"
                    defaultChecked
                    disabled
                />
            </form>
        );

        expect(
            new FormData(screen.getByRole("form")).has(
                "appointment"
            )
        ).toBe(false);
    });

    it("restores default selection on form reset", async () => {
        const user = userEvent.setup();

        render(
            <form>
                <RadioGroup />
                <button type="reset">Reset</button>
            </form>
        );

        await user.click(
            screen.getByRole("radio", { name: "Scheduled" })
        );

        await user.click(screen.getByRole("button"));

        expect(
            screen.getByRole("radio", { name: "Walk-in" })
        ).toBeChecked();
    });

    it("integrates with React Hook Form", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<HookFormRadio onSubmit={onSubmit} />);

        await user.click(
            screen.getByRole("radio", { name: "Scheduled" })
        );

        await user.click(
            screen.getByRole("button", { name: "Submit" })
        );

        expect(onSubmit).toHaveBeenCalledWith(
            { appointment: "scheduled" },
            expect.anything()
        );
    });
});
