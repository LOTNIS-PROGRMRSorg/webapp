import './brand.css';

/** The three pieces of the Lotnis mark: the wall, the floor and the pin. */
const WALL = 'M0 46 L55 0 V126 L0 174 Z';
const FLOOR = 'M4 180 L57 135 H150 L110 180 Z';
const PIN =
  'M95 59 C80 59 70 70 70 84 C70 99 95 125 95 125 C95 125 120 99 120 84 C120 70 110 59 95 59 Z M95 73 A11 11 0 1 0 95 95 A11 11 0 1 0 95 73 Z';

const Mark = () => (
  <g className="lotnis-mark">
    <path className="lm-wall" d={WALL} />
    <path className="lm-floor" d={FLOOR} />
    <path className="lm-pin" fillRule="evenodd" d={PIN} />
  </g>
);

/** The full logo. The word takes the colour of the text around it, so it works on paper and on photographs. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg className={`lotnis-logo ${className}`} viewBox="0 0 514 180" aria-hidden="true" focusable="false">
      <Mark />
      <g fill="currentColor" transform="translate(180 133) scale(0.105 -0.105)">
        <path transform="translate(0 0)" d="M83 0V700H245V132H596V0Z" />
        <path
          transform="translate(592 0)"
          d="M328 -8Q242 -8 175.5 28.0Q109 64 70.5 126.5Q32 189 32 269Q32 350 70.5 412.5Q109 475 175.5 510.5Q242 546 328 546Q413 546 480.0 510.5Q547 475 585.0 413.0Q623 351 623 269Q623 189 585.0 126.5Q547 64 480.0 28.0Q413 -8 328 -8ZM328 120Q367 120 398.0 138.0Q429 156 447.0 189.5Q465 223 465 269Q465 316 447.0 349.0Q429 382 398.0 400.0Q367 418 328 418Q289 418 258.0 400.0Q227 382 208.5 349.0Q190 316 190 269Q190 223 208.5 189.5Q227 156 258.0 138.0Q289 120 328 120Z"
        />
        <path
          transform="translate(1235 0)"
          d="M292 -8Q197 -8 144.0 40.5Q91 89 91 185V657H247V187Q247 153 265.0 134.5Q283 116 314 116Q351 116 377 136L419 26Q395 9 361.5 0.5Q328 -8 292 -8ZM8 418V538H381V418Z"
        />
        <path
          transform="translate(1658 0)"
          d="M72 0V538H221V389L193 434Q222 488 276.0 517.0Q330 546 399 546Q463 546 513.5 520.5Q564 495 593.0 442.5Q622 390 622 308V0H466V284Q466 349 437.5 380.0Q409 411 357 411Q320 411 290.5 395.5Q261 380 244.5 348.0Q228 316 228 266V0Z"
        />
        <path
          transform="translate(2337 0)"
          d="M72 0V538H228V0ZM150 613Q107 613 80.0 638.0Q53 663 53 700Q53 737 80.0 762.0Q107 787 150 787Q193 787 220.0 763.5Q247 740 247 703Q247 664 220.5 638.5Q194 613 150 613Z"
        />
        <path
          transform="translate(2626 0)"
          d="M253 -8Q184 -8 120.5 8.5Q57 25 20 50L72 162Q109 139 159.5 124.5Q210 110 259 110Q313 110 335.5 123.0Q358 136 358 159Q358 178 340.5 187.5Q323 197 294.0 202.0Q265 207 230.5 212.0Q196 217 161.0 225.5Q126 234 97.0 251.0Q68 268 50.5 297.0Q33 326 33 372Q33 423 62.5 462.0Q92 501 148.0 523.5Q204 546 282 546Q337 546 394.0 534.0Q451 522 489 499L437 388Q398 411 358.5 419.5Q319 428 282 428Q230 428 206.0 414.0Q182 400 182 378Q182 358 199.5 348.0Q217 338 246.0 332.0Q275 326 309.5 321.5Q344 317 379.0 308.0Q414 299 442.5 282.5Q471 266 489.0 237.5Q507 209 507 163Q507 113 477.0 74.5Q447 36 390.5 14.0Q334 -8 253 -8Z"
        />
      </g>
    </svg>
  );
}

/** Shown while a page's code is on its way: the mark puts itself together, then the pin keeps time. */
export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="page-loader" role="status" aria-label={label}>
      <svg className="lotnis-loader" viewBox="0 0 150 180" aria-hidden="true">
        <Mark />
      </svg>
    </div>
  );
}
