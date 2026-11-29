import { INameValue } from '../interfaces/name-value.interface';

export type EarningTileAmountProperty =
  | 'stopwatchAmount'
  | 'currentHourAmount'
  | 'currentDayAmount'
  | 'currentWeekAmount'
  | 'currentMonthAmount'
  | 'currentYearAmount';

export type EarningTileTotalAmountProperty =
  'totalHourAmount' | 'totalDayAmount' | 'totalWeekAmount' | 'totalMonthAmount' | 'totalYearAmount';

export interface EarningTile {
  codeName: string;
  title: string;
  amountProperty: EarningTileAmountProperty;
  totalAmountProperty: EarningTileTotalAmountProperty | null;
}

export namespace AppConstants {
  export class Common {
    public static readonly CURRENCY_SYMBOLS: Array<string> = [
      '$',
      '€',
      '£',
      '‎₽',
      'Fr.',
      'kr',
      'CN¥',
      'C$',
      '₣',
      '₹',
      '￥',
      'zł',
      'R$',
      '₴',
      '₩',
      '฿',
      '₫',
      '₲',
      '₱',
      '₦',
      '₪',
      '₡',
      '৳',
    ];

    public static readonly DEFAULT_CURRENCY_SYMBOL = '$';

    public static readonly FREQUENCIES: Array<INameValue> = [
      { name: $localize`:@@frequencies.per-hour:per hour`, value: 'hour' },
      { name: $localize`:@@frequencies.per-day:per day`, value: 'day' },
      { name: $localize`:@@frequencies.per-week:per week`, value: 'week' },
      { name: $localize`:@@frequencies.per-month:per month`, value: 'month' },
      { name: $localize`:@@frequencies.per-year:per year`, value: 'year' },
    ];

    public static readonly COMPARE_TOOL_MAX_PERSONS: number = 5;

    public static readonly FIRST_USER_DEFAULT_NAME = $localize`:@@first-user-default-name:You`;

    public static readonly TILES: EarningTile[] = [
      {
        codeName: 'stopwatch',
        title: $localize`:@@tiles.stopwatch:Stopwatch`,
        amountProperty: 'stopwatchAmount',
        totalAmountProperty: null,
      },
      {
        codeName: 'hour',
        title: $localize`:@@tiles.this-hour:This hour`,
        amountProperty: 'currentHourAmount',
        totalAmountProperty: 'totalHourAmount',
      },
      {
        codeName: 'today',
        title: $localize`:@@tiles.today:today`,
        amountProperty: 'currentDayAmount',
        totalAmountProperty: 'totalDayAmount',
      },
      {
        codeName: 'week',
        title: $localize`:@@tiles.this-week:This week`,
        amountProperty: 'currentWeekAmount',
        totalAmountProperty: 'totalWeekAmount',
      },
      {
        codeName: 'month',
        title: $localize`:@@tiles.this-month:This month`,
        amountProperty: 'currentMonthAmount',
        totalAmountProperty: 'totalMonthAmount',
      },
      {
        codeName: 'year',
        title: $localize`:@@tiles.this-year:This year`,
        amountProperty: 'currentYearAmount',
        totalAmountProperty: 'totalYearAmount',
      },
    ];

    // Same hues as before (rose, blue, amber, purple, teal), darkened so every bar reaches 3:1
    // against the white chart (WCAG 1.4.11) and every value label, drawn in its bar's colour,
    // reaches 4.5:1 (WCAG 1.4.3).
    public static readonly CHART_BACKGROUND_COLOURS: string[] = [
      '#c8375f',
      '#2b6cb0',
      '#9a6700',
      '#6b46c1',
      '#0f766e',
    ];
  }
}
