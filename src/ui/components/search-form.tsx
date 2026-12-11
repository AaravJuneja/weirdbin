import { searchCopy } from "../copy";

interface SearchFormProps {
  variant: "hero" | "compact" | "full";
  q?: string;
  hideLabeled: boolean;
  from?: number;
  to?: number;
  minYear?: number;
  maxYear?: number;
  /** A visible label above the input. Without one the placeholder does the job. */
  label?: string;
}

export function SearchForm(props: SearchFormProps) {
  const { variant, q = "", hideLabeled } = props;
  const id = `q-${variant}`;
  const showHideOption = variant !== "compact";

  return (
    <form class={`search-form search-form-${variant}`} method="get" action="/search">
      {props.label ? (
        <label class="search-label" for={id}>
          {props.label}
        </label>
      ) : null}
      <div class="search-row">
        <input
          id={id}
          class="search-input"
          type="search"
          name="q"
          value={q}
          placeholder={searchCopy.placeholder}
          autocomplete="off"
          enterkeyhint="search"
          maxlength={200}
          required={variant === "hero"}
        />
        <button class="button button-ink" type="submit">
          {searchCopy.submit}
        </button>
      </div>
      {showHideOption ? (
        <label class="check">
          <input type="checkbox" name="hide" value="labeled" checked={hideLabeled} />
          <span>{searchCopy.hideLabeled}</span>
        </label>
      ) : hideLabeled ? (
        <input type="hidden" name="hide" value="labeled" />
      ) : null}
      {variant === "full" ? <ExactYears {...props} /> : null}
    </form>
  );
}

function ExactYears({ from, to, minYear = 1900, maxYear }: SearchFormProps) {
  const isEra = from !== undefined && to !== undefined && from % 10 === 0 && (to === from + 9 || to === maxYear);
  const open = (from !== undefined || to !== undefined) && !isEra;
  return (
    <details class="exact-years" open={open}>
      <summary>{searchCopy.exactYears}</summary>
      <div class="year-fields">
        <label class="field">
          <span>{searchCopy.from}</span>
          <input type="number" name="from" inputmode="numeric" min={minYear} max={maxYear} value={from?.toString() ?? ""} />
        </label>
        <label class="field">
          <span>{searchCopy.to}</span>
          <input type="number" name="to" inputmode="numeric" min={minYear} max={maxYear} value={to?.toString() ?? ""} />
        </label>
        <button class="button button-quiet" type="submit">
          {searchCopy.applyYears}
        </button>
      </div>
    </details>
  );
}
