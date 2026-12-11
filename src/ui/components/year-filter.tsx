import { searchCopy } from "../copy";
import { searchHref } from "../urls";

interface YearFilterProps {
  q: string;
  from?: number;
  to?: number;
  hideLabeled: boolean;
  maxYear: number;
}

interface Era {
  name: string;
  from?: number;
  to?: number;
}

export function eras(maxYear: number): Era[] {
  const list: Era[] = [{ name: searchCopy.anyYear }];
  for (let start = 1990; start <= maxYear; start += 10) {
    list.push({ name: `${start}s`, from: start, to: Math.min(start + 9, maxYear) });
  }
  return list;
}

/** Era shortcuts. Each one is a plain link that keeps the query and the hide option. */
export function YearFilter({ q, from, to, hideLabeled, maxYear }: YearFilterProps) {
  return (
    <nav class="year-filter">
      <span class="year-filter-name">
        {searchCopy.years}
      </span>
      <ul>
        {eras(maxYear).map((era) => {
          const current = era.from === from && era.to === to;
          return (
            <li>
              <a class={current ? "era is-current" : "era"} href={searchHref({ q, from: era.from, to: era.to, hideLabeled })}>
                {era.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
