import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ICONS, TRANSLATION } from '../../utils/Constants';
import Icon from '../Icon';

const parseDate = (value) => {
    if (!value) return null;
    const [year, month, day] = value.split('-').map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
};

const toDateValue = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export default function LocalizedDatePicker({ id, value, onChange, label, placeholder, disabled = false, localeOverride }) {
    const { t, i18n } = useTranslation(TRANSLATION.TRANSLATION, { keyPrefix: TRANSLATION.CAR });
    const locale = localeOverride || ((i18n.resolvedLanguage || i18n.language || 'fi').startsWith('fi') ? 'fi-FI' : 'en-GB');
    const mondayFirst = locale === 'fi-FI';
    const selectedDate = parseDate(value);
    const [isOpen, setIsOpen] = useState(false);
    const [visibleMonth, setVisibleMonth] = useState(() => {
        const initial = selectedDate || new Date();
        return new Date(initial.getFullYear(), initial.getMonth(), 1);
    });
    const rootRef = useRef(null);

    useEffect(() => {
        const dateFromValue = parseDate(value);
        if (dateFromValue) {
            setVisibleMonth(new Date(dateFromValue.getFullYear(), dateFromValue.getMonth(), 1));
        }
    }, [value]);

    useEffect(() => {
        if (!isOpen) return undefined;
        const handleOutsideClick = (event) => {
            if (rootRef.current && !rootRef.current.contains(event.target)) setIsOpen(false);
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [isOpen]);

    const weekDays = useMemo(() => {
        const start = mondayFirst ? new Date(2024, 0, 1) : new Date(2024, 0, 7);
        return Array.from({ length: 7 }, (_, index) => {
            const date = new Date(start);
            date.setDate(start.getDate() + index);
            return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);
        });
    }, [locale, mondayFirst]);

    const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(visibleMonth);
    const selectedLabel = selectedDate ? new Intl.DateTimeFormat(locale).format(selectedDate) : '';
    const firstOfMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
    const weekOffset = (firstOfMonth.getDay() - (mondayFirst ? 1 : 0) + 7) % 7;
    const calendarCells = [
        ...Array.from({ length: weekOffset }, (_, index) => ({ key: `blank-${index}` })),
        ...Array.from({ length: daysInMonth }, (_, index) => {
            const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), index + 1);
            return { key: toDateValue(date), date };
        })
    ];
    const todayValue = toDateValue(new Date());

    const changeMonth = (amount) => {
        setVisibleMonth((month) => new Date(month.getFullYear(), month.getMonth() + amount, 1));
    };

    const selectDate = (date) => {
        onChange(toDateValue(date));
        setIsOpen(false);
    };

    const selectTodayAndShowIt = () => {
        const today = new Date();
        setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
        onChange(toDateValue(today));
    };

    return (
        <div
            className='localized-date-picker'
            ref={rootRef}
            onKeyDown={(event) => {
                if (event.key === 'Escape') setIsOpen(false);
            }}
        >
            <div className='input-group'>
                <input
                    id={id}
                    type='text'
                    readOnly
                    autoComplete='off'
                    className='form-control localized-date-picker-field'
                    disabled={disabled}
                    aria-label={label}
                    aria-haspopup='dialog'
                    aria-expanded={isOpen}
                    value={selectedLabel}
                    placeholder={placeholder || label}
                    onClick={() => setIsOpen((open) => !open)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setIsOpen((open) => !open);
                        }
                    }}
                />
                <button
                    className='btn btn-outline-secondary localized-date-picker-toggle'
                    type='button'
                    disabled={disabled}
                    aria-label={t('calendar_open')}
                    aria-expanded={isOpen}
                    onClick={() => setIsOpen((open) => !open)}
                >
                    <Icon name={ICONS.CALENDAR} />
                </button>
            </div>

            {isOpen && (
                <div className='localized-date-calendar' role='dialog' aria-label={monthLabel} lang={locale}>
                    <div className='localized-date-calendar-header'>
                        <button type='button' className='btn btn-sm btn-outline-secondary' aria-label={t('calendar_previous_month')} onClick={() => changeMonth(-1)}>‹</button>
                        <strong aria-live='polite'>{monthLabel}</strong>
                        <button type='button' className='btn btn-sm btn-outline-secondary' aria-label={t('calendar_next_month')} onClick={() => changeMonth(1)}>›</button>
                    </div>
                    <div className='localized-date-calendar-grid' role='group' aria-label={monthLabel}>
                        {weekDays.map((day, index) => (
                            <span className='localized-date-calendar-weekday' key={`${day}-${index}`}>{day}</span>
                        ))}
                        {calendarCells.map((cell) => {
                            if (!cell.date) return <span key={cell.key} aria-hidden='true' />;
                            const dateValue = cell.key;
                            const fullDateLabel = new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(cell.date);
                            const isSelected = dateValue === value;
                            const isToday = dateValue === todayValue;
                            return (
                                <button
                                    type='button'
                                    key={cell.key}
                                    className={`localized-date-calendar-day${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                                    aria-label={fullDateLabel}
                                    aria-pressed={isSelected}
                                    aria-current={isToday ? 'date' : undefined}
                                    onClick={() => selectDate(cell.date)}
                                >
                                    {cell.date.getDate()}
                                </button>
                            );
                        })}
                    </div>
                    <button type='button' className='btn btn-sm btn-link localized-date-calendar-today' onClick={selectTodayAndShowIt}>
                        {t('calendar_today')}
                    </button>
                </div>
            )}
        </div>
    );
}
