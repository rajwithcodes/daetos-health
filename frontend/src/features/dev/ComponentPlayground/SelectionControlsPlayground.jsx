
import { useState } from "react";

import Button from "../../../components/ui/Button";
import Select from "../../../components/ui/Select";
import Checkbox from "../../../components/ui/Checkbox";
import Radio from "../../../components/ui/Radio";
import Switch from "../../../components/ui/Switch";

const SELECT_SIZES = ["sm", "md", "lg", "xl"];

const SELECTION_SIZES = ["sm", "md", "lg"];

const DEPARTMENT_OPTIONS = [
    { value: "orthopedics", label: "Orthopedics" },
    { value: "general", label: "General Medicine" },
    { value: "radiology", label: "Radiology" },
    { value: "pharmacy", label: "Pharmacy" },
    {
        value: "unavailable",
        label: "Unavailable department",
        disabled: true,
    },
];

const APPOINTMENT_OPTIONS = [
    { value: "walk-in", label: "Walk-in" },
    { value: "scheduled", label: "Scheduled" },
    { value: "follow-up", label: "Follow-up" },
];

function DemoField({ id, label, error, children }) {
    return (
        <div className="dh-playground__field">
            <label htmlFor={id}>{label}</label>

            {children}

            {error && (
                <p
                    id={`${id}-error`}
                    className="dh-playground__field-error"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

function SelectionControlsPlayground({ Section, onSubmit }) {
    const [department, setDepartment] = useState("");
    const [consent, setConsent] = useState(false);
    const [appointment, setAppointment] = useState("walk-in");
    const [notifications, setNotifications] = useState(false);

    const [selectedDepartments, setSelectedDepartments] =
        useState(["orthopedics"]);

    const [submittedData, setSubmittedData] = useState(null);

    const selectableDepartments = DEPARTMENT_OPTIONS.filter(
        (option) => !option.disabled
    );

    const allSelected =
        selectedDepartments.length === selectableDepartments.length;

    const partiallySelected =
        selectedDepartments.length > 0 && !allSelected;

    function toggleAllDepartments(checked) {
        setSelectedDepartments(
            checked
                ? selectableDepartments.map((option) => option.value)
                : []
        );
    }

    function toggleDepartment(value, checked) {
        setSelectedDepartments((previous) => {
            if (checked) {
                return previous.includes(value)
                    ? previous
                    : [...previous, value];
            }

            return previous.filter((item) => item !== value);
        });
    }

    function handleNativeSubmit(event) {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);

        setSubmittedData(
            Object.fromEntries(formData.entries())
        );

        onSubmit?.(event);
    }

    function resetControlledStates() {
        setDepartment("");
        setConsent(false);
        setAppointment("walk-in");
        setNotifications(false);
        setSelectedDepartments(["orthopedics"]);
    }

    return (
        <>
            {/* Select states */}

            <Section
                title="Select states"
                description="Verify placeholders, selected values, validation and disabled options."
            >
                <div className="dh-playground__fields">
                    <DemoField
                        id="demo-select-default"
                        label="Department"
                    >
                        <Select
                            id="demo-select-default"
                            placeholder="Select department"
                            options={DEPARTMENT_OPTIONS}
                        />
                    </DemoField>

                    <DemoField
                        id="demo-select-selected"
                        label="Selected department"
                    >
                        <Select
                            id="demo-select-selected"
                            defaultValue="orthopedics"
                            options={DEPARTMENT_OPTIONS}
                        />
                    </DemoField>

                    <DemoField
                        id="demo-select-required"
                        label="Required department"
                    >
                        <Select
                            id="demo-select-required"
                            placeholder="Select department"
                            options={DEPARTMENT_OPTIONS}
                            required
                        />
                    </DemoField>

                    <DemoField
                        id="demo-select-invalid"
                        label="Invalid department"
                        error="Department selection is required."
                    >
                        <Select
                            id="demo-select-invalid"
                            placeholder="Select department"
                            options={DEPARTMENT_OPTIONS}
                            invalid
                            aria-describedby="demo-select-invalid-error"
                        />
                    </DemoField>

                    <DemoField
                        id="demo-select-disabled"
                        label="Disabled department"
                    >
                        <Select
                            id="demo-select-disabled"
                            defaultValue="orthopedics"
                            options={DEPARTMENT_OPTIONS}
                            disabled
                        />
                    </DemoField>

                    <DemoField
                        id="demo-select-grouped"
                        label="Grouped options"
                    >
                        <Select
                            id="demo-select-grouped"
                            placeholder="Select service"
                        >
                            <optgroup label="Clinical">
                                <option value="consultation">
                                    Consultation
                                </option>

                                <option value="follow-up">
                                    Follow-up
                                </option>
                            </optgroup>

                            <optgroup label="Diagnostics">
                                <option value="xray">
                                    X-ray
                                </option>

                                <option value="laboratory">
                                    Laboratory
                                </option>
                            </optgroup>
                        </Select>
                    </DemoField>
                </div>
            </Section>

            {/* Select sizes */}

            <Section
                title="Select sizes"
                description="Compare all four selection control sizes."
            >
                <div className="dh-playground__fields">
                    {SELECT_SIZES.map((size) => (
                        <DemoField
                            key={size}
                            id={`demo-select-size-${size}`}
                            label={`Size ${size.toUpperCase()}`}
                        >
                            <Select
                                id={`demo-select-size-${size}`}
                                size={size}
                                options={DEPARTMENT_OPTIONS}
                                defaultValue="orthopedics"
                            />
                        </DemoField>
                    ))}

                    <DemoField
                        id="demo-select-compact"
                        label="Non-full-width select"
                    >
                        <div className="dh-playground__row">
                            <Select
                                id="demo-select-compact"
                                fullWidth={false}
                                options={DEPARTMENT_OPTIONS}
                                defaultValue="radiology"
                            />
                        </div>
                    </DemoField>
                </div>
            </Section>

            {/* Checkbox states */}

            <Section
                title="Checkbox states"
                description="Verify checked, unchecked, invalid and disabled behavior."
            >
                <div className="dh-playground__selection-stack">
                    <Checkbox label="Default unchecked" />

                    <Checkbox
                        label="Default checked"
                        defaultChecked
                    />

                    <Checkbox
                        label="Disabled unchecked"
                        disabled
                    />

                    <Checkbox
                        label="Disabled checked"
                        defaultChecked
                        disabled
                    />

                    <div className="dh-playground__field">
                        <Checkbox
                            label="Patient consent received"
                            invalid
                            aria-describedby="demo-checkbox-error"
                        />

                        <p
                            id="demo-checkbox-error"
                            className="dh-playground__field-error"
                        >
                            Patient consent is required.
                        </p>
                    </div>
                </div>
            </Section>

            {/* Checkbox sizes */}

            <Section
                title="Checkbox sizes"
                description="Compare indicator dimensions and label alignment."
            >
                <div className="dh-playground__selection-stack">
                    {SELECTION_SIZES.map((size) => (
                        <Checkbox
                            key={size}
                            size={size}
                            label={`Size ${size.toUpperCase()}`}
                            defaultChecked
                        />
                    ))}
                </div>
            </Section>

            {/* Indeterminate checkbox */}

            <Section
                title="Indeterminate checkbox"
                description="Verify parent and child selection synchronization."
            >
                <fieldset className="dh-playground__selection-group">
                    <legend>Department selection</legend>

                    <Checkbox
                        label="Select all departments"
                        checked={allSelected}
                        indeterminate={partiallySelected}
                        onChange={(event) => {
                            toggleAllDepartments(event.target.checked);
                        }}
                    />

                    <div className="dh-playground__selection-children">
                        {selectableDepartments.map((option) => (
                            <Checkbox
                                key={option.value}
                                label={option.label}
                                checked={selectedDepartments.includes(
                                    option.value
                                )}
                                onChange={(event) => {
                                    toggleDepartment(
                                        option.value,
                                        event.target.checked
                                    );
                                }}
                            />
                        ))}
                    </div>
                </fieldset>

                <p
                    className="dh-playground__field-hint"
                    role="status"
                >
                    Selected: {selectedDepartments.length} of{" "}
                    {selectableDepartments.length}
                </p>
            </Section>

            {/* Radio states */}

            <Section
                title="Radio states"
                description="Verify mutually exclusive selection and disabled options."
            >
                <fieldset className="dh-playground__selection-group">
                    <legend>Appointment type</legend>

                    {APPOINTMENT_OPTIONS.map((option) => (
                        <Radio
                            key={option.value}
                            name="demo-radio-appointment"
                            value={option.value}
                            label={option.label}
                            defaultChecked={option.value === "walk-in"}
                        />
                    ))}

                    <Radio
                        name="demo-radio-appointment"
                        value="unavailable"
                        label="Unavailable appointment"
                        disabled
                    />
                </fieldset>

                <fieldset className="dh-playground__selection-group">
                    <legend>Disabled radio states</legend>

                    <Radio
                        name="demo-radio-disabled"
                        value="selected"
                        label="Disabled selected"
                        defaultChecked
                        disabled
                    />

                    <Radio
                        name="demo-radio-disabled"
                        value="unselected"
                        label="Disabled unselected"
                        disabled
                    />
                </fieldset>

                <fieldset
                    className="dh-playground__selection-group"
                    aria-describedby="demo-radio-error"
                >
                    <legend>Payment method</legend>

                    <Radio
                        name="demo-radio-invalid"
                        value="cash"
                        label="Cash"
                        invalid
                        aria-describedby="demo-radio-error"
                    />

                    <Radio
                        name="demo-radio-invalid"
                        value="upi"
                        label="UPI"
                        invalid
                        aria-describedby="demo-radio-error"
                    />

                    <p
                        id="demo-radio-error"
                        className="dh-playground__field-error"
                    >
                        Select a payment method.
                    </p>
                </fieldset>
            </Section>

            {/* Radio sizes */}

            <Section
                title="Radio sizes"
                description="Compare indicator and inner-dot dimensions."
            >
                <div className="dh-playground__selection-stack">
                    {SELECTION_SIZES.map((size) => (
                        <Radio
                            key={size}
                            name={`demo-radio-size-${size}`}
                            value={size}
                            size={size}
                            label={`Size ${size.toUpperCase()}`}
                            defaultChecked
                        />
                    ))}
                </div>
            </Section>

            {/* Switch states */}

            <Section
                title="Switch states"
                description="Verify binary settings, disabled states and validation."
            >
                <div className="dh-playground__selection-stack">
                    <Switch label="Default OFF" />

                    <Switch
                        label="Default ON"
                        defaultChecked
                    />

                    <Switch
                        label="Disabled OFF"
                        disabled
                    />

                    <Switch
                        label="Disabled ON"
                        defaultChecked
                        disabled
                    />

                    <div className="dh-playground__field">
                        <Switch
                            label="Required notification setting"
                            invalid
                            aria-describedby="demo-switch-error"
                        />

                        <p
                            id="demo-switch-error"
                            className="dh-playground__field-error"
                        >
                            Review this setting.
                        </p>
                    </div>

                    <Switch
                        label="Invalid ON"
                        defaultChecked
                        invalid
                        aria-describedby="demo-switch-error"
                    />
                </div>
            </Section>

            {/* Switch sizes */}

            <Section
                title="Switch sizes"
                description="Compare track dimensions and thumb alignment."
            >
                <div className="dh-playground__selection-stack">
                    {SELECTION_SIZES.map((size) => (
                        <Switch
                            key={size}
                            size={size}
                            label={`Size ${size.toUpperCase()}`}
                            defaultChecked
                        />
                    ))}
                </div>
            </Section>

            {/* Controlled interactions */}

            <Section
                title="Controlled selection controls"
                description="Verify React state synchronization across all four components."
            >
                <div className="dh-playground__fields">
                    <DemoField
                        id="demo-controlled-department"
                        label="Department"
                    >
                        <Select
                            id="demo-controlled-department"
                            value={department}
                            placeholder="Select department"
                            options={DEPARTMENT_OPTIONS}
                            onChange={(event) => {
                                setDepartment(event.target.value);
                            }}
                        />
                    </DemoField>

                    <Checkbox
                        label="Patient consent received"
                        checked={consent}
                        onChange={(event) => {
                            setConsent(event.target.checked);
                        }}
                    />

                    <fieldset className="dh-playground__selection-group">
                        <legend>Appointment type</legend>

                        {APPOINTMENT_OPTIONS.map((option) => (
                            <Radio
                                key={option.value}
                                name="demo-controlled-appointment"
                                value={option.value}
                                label={option.label}
                                checked={appointment === option.value}
                                onChange={(event) => {
                                    setAppointment(event.target.value);
                                }}
                            />
                        ))}
                    </fieldset>

                    <Switch
                        label="Enable notifications"
                        checked={notifications}
                        onChange={(event) => {
                            setNotifications(event.target.checked);
                        }}
                    />

                    <pre className="dh-playground__state-preview">
                        {JSON.stringify(
                            {
                                department,
                                consent,
                                appointment,
                                notifications,
                            },
                            null,
                            2
                        )}
                    </pre>

                    <Button
                        variant="secondary"
                        onClick={resetControlledStates}
                    >
                        Reset controlled states
                    </Button>
                </div>
            </Section>

            {/* Native form interactions */}

            <Section
                title="Selection form interactions"
                description="Verify native validation, FormData and form reset."
            >
                <form
                    className="dh-playground__fields"
                    onSubmit={handleNativeSubmit}
                    onReset={() => setSubmittedData(null)}
                >
                    <DemoField
                        id="demo-form-department"
                        label="Department"
                    >
                        <Select
                            id="demo-form-department"
                            name="department"
                            placeholder="Select department"
                            options={DEPARTMENT_OPTIONS}
                            required
                        />
                    </DemoField>

                    <Checkbox
                        name="consent"
                        value="accepted"
                        label="I confirm patient consent"
                        required
                    />

                    <fieldset className="dh-playground__selection-group">
                        <legend>Appointment type</legend>

                        {APPOINTMENT_OPTIONS.map((option) => (
                            <Radio
                                key={option.value}
                                name="appointmentType"
                                value={option.value}
                                label={option.label}
                                required
                            />
                        ))}
                    </fieldset>

                    <Switch
                        name="notifications"
                        value="enabled"
                        label="Enable notifications"
                        defaultChecked
                    />

                    <Checkbox
                        name="disabledField"
                        value="excluded"
                        label="Disabled form field"
                        defaultChecked
                        disabled
                    />

                    <div className="dh-playground__row">
                        <Button type="submit">
                            Submit selection form
                        </Button>

                        <Button
                            type="reset"
                            variant="secondary"
                        >
                            Reset form
                        </Button>
                    </div>
                </form>

                <div role="status" aria-live="polite">
                    <pre className="dh-playground__state-preview">
                        {submittedData === null
                            ? "No form submission yet."
                            : JSON.stringify(submittedData, null, 2)}
                    </pre>
                </div>
            </Section>

            {/* Disabled fieldset */}

            <Section
                title="Inherited disabled states"
                description="Verify native fieldset-disabled behavior without individual disabled props."
            >
                <fieldset
                    disabled
                    className="dh-playground__selection-group"
                >
                    <legend>Disabled settings</legend>

                    <Select
                        id="demo-fieldset-select"
                        aria-label="Disabled department"
                        options={DEPARTMENT_OPTIONS}
                        defaultValue="orthopedics"
                    />

                    <Checkbox
                        label="Disabled consent"
                        defaultChecked
                    />

                    <Radio
                        name="demo-fieldset-radio"
                        value="selected"
                        label="Disabled appointment"
                        defaultChecked
                    />

                    <Switch
                        label="Disabled notifications"
                        defaultChecked
                    />
                </fieldset>
            </Section>

            {/* Edge cases */}

            <Section
                title="Selection control edge cases"
                description="Verify fallback sizes, accessible names and long content."
            >
                <div className="dh-playground__fields">
                    <Select
                        id="demo-select-fallback"
                        aria-label="Fallback select size"
                        size="invalid-size"
                        options={DEPARTMENT_OPTIONS}
                        defaultValue="orthopedics"
                    />

                    <Checkbox
                        size="invalid-size"
                        label="Fallback checkbox size"
                    />

                    <Radio
                        size="invalid-size"
                        name="demo-radio-fallback"
                        value="fallback"
                        label="Fallback radio size"
                    />

                    <Switch
                        size="invalid-size"
                        label="Fallback switch size"
                    />

                    <Select
                        id="demo-select-long-label"
                        aria-label="Long department name"
                        options={[
                            {
                                value: "long",
                                label: "Department of Orthopedic Surgery and Advanced Musculoskeletal Rehabilitation Services",
                            },
                        ]}
                        defaultValue="long"
                    />

                    <Checkbox
                        label="I confirm that all necessary information has been explained before proceeding with this fictional demonstration."
                    />

                    <Radio
                        name="demo-radio-long-label"
                        value="long"
                        label="Schedule an appointment for advanced orthopedic consultation and follow-up evaluation."
                    />

                    <Switch
                        label="Enable automatic appointment reminders for all upcoming fictional hospital appointments."
                    />

                    <div className="dh-playground__row">
                        <Checkbox aria-label="Label-free checkbox" />

                        <Radio
                            name="demo-label-free-radio"
                            value="selected"
                            aria-label="Label-free radio"
                        />

                        <Switch aria-label="Label-free switch" />
                    </div>
                </div>
            </Section>
        </>
    );
}

export default SelectionControlsPlayground;
