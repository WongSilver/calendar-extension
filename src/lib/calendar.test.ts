import { describe, expect, test } from 'bun:test';
import {
  LAYOUT,
  MAX_YEAR,
  MIN_YEAR,
  SIDEBAR_HEIGHTS,
  YEARS,
  getDayCellStyles,
  getFullLunarInfo,
  getLunarInfo,
  type CalendarDay,
} from './calendar';
import { formatDate, getHolidayInfo, initializeHolidays } from './holidays';

describe('calendar invariants and lunar helpers', () => {
  test('year bounds stay within 1900..2100 and sidebar height budget stays 430px', () => {
    expect(MIN_YEAR).toBe(1900);
    expect(MAX_YEAR).toBe(2100);
    expect(YEARS[0]).toBe(1900);
    expect(YEARS[YEARS.length - 1]).toBe(2100);
    expect(YEARS).toHaveLength(201);

    const sidebarTotal = SIDEBAR_HEIGHTS.dateDetail + SIDEBAR_HEIGHTS.stats + SIDEBAR_HEIGHTS.nextHoliday;
    expect(sidebarTotal + LAYOUT.gap * 2).toBe(LAYOUT.calendarHeight);
  });

  test('computes lunar festival and full lunar details for Spring Festival 2026', () => {
    const springFestival = new Date(2026, 1, 17); // 2026-02-17: 农历丙午年正月初一
    const summary = getLunarInfo(springFestival);
    expect(summary.lunarDay).toBe('初一');
    expect(summary.lunarFestivalName).toBe('春节');
    expect(summary.lunarText).toBe('春节');
    expect(summary.isLunarFestival).toBe(true);

    const full = getFullLunarInfo(springFestival);
    expect(full.yearShengXiao).toBe('马');
    expect(full.yearGanZhi).toBe('丙午');
  });

  test('applies holiday, workday, selected, and today style precedence', () => {
    const baseDay: CalendarDay = {
      date: new Date(2026, 4, 1),
      isCurrentMonth: true,
      holidayInfo: { name: '劳动节', isHoliday: true, isWorkday: false, isWeekend: false },
      lunarDay: '十五',
      lunarMonth: '三',
      lunarText: '十五',
      isLunarFestival: false,
      lunarFestivalName: '',
    };

    const holidaySelected = getDayCellStyles(baseDay, true, false);
    expect(holidaySelected.bgClass).toContain('bg-red-100');
    expect(holidaySelected.borderClass).toContain('border-sky-400');

    const plainSelected = getDayCellStyles(
      { ...baseDay, holidayInfo: { name: '', isHoliday: false, isWorkday: false, isWeekend: false } },
      true,
      false,
    );
    expect(plainSelected.bgClass).toContain('bg-sky-100');

    const workday = getDayCellStyles(
      { ...baseDay, holidayInfo: { name: '调休', isHoliday: false, isWorkday: true, isWeekend: true } },
      false,
      false,
    );
    expect(workday.bgClass).toContain('bg-orange-100');
  });
});

describe('holidays local date formatting and offline defaults', () => {
  test('formatDate uses local calendar YYYY-MM-DD padding', () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(formatDate(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  test('initializeHolidays and getHolidayInfo work safely without window/localStorage', () => {
    const init = initializeHolidays();
    expect(init.hasData).toBe(false);
    expect(init.shouldRefresh).toBe(true);

    const saturday = getHolidayInfo(new Date(2026, 0, 3)); // 2026-01-03 Saturday
    expect(saturday.isWeekend).toBe(true);
    expect(saturday.isHoliday).toBe(false);
    expect(saturday.isWorkday).toBe(false);

    const monday = getHolidayInfo(new Date(2026, 0, 5)); // 2026-01-05 Monday
    expect(monday.isWeekend).toBe(false);
  });
});
