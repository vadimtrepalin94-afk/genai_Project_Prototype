type Props<T extends string> = {
  name: string; legend: string; value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void; testPrefix: string;
};

/** Native radios: arrow keys move between methods, works with screen readers and touch. */
export function MethodChoice<T extends string>({ name, legend, value, options, onChange, testPrefix }: Props<T>) {
  return (
    <fieldset className="method">
      <legend>{legend}</legend>
      <div className="method-seg">
        {options.map(([v, l]) => (
          <label key={v} className={value === v ? "sel" : ""}>
            <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} data-testid={`${testPrefix}-${v}`} />
            <span>{l}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
