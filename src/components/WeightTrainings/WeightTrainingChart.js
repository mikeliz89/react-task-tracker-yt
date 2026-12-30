import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { ICONS, TRANSLATION } from '../../utils/Constants';
import Button from '../Buttons/Button';

const getLocalDate = (value) => {
    if (!value) return null;
    const [year, month, day] = value.split('-').map(Number);
    return year && month && day ? new Date(year, month - 1, day) : new Date(value);
};

export default function WeightTrainingChart({ lifts, trainingType = 'max' }) {
    const { t, i18n } = useTranslation(TRANSLATION.TRANSLATION, { keyPrefix: 'weighttrainings' });
    const [isDateAsc, setIsDateAsc] = useState(true);
    const locale = i18n.resolvedLanguage || i18n.language;

    const sortedData = useMemo(() => (
        [...lifts].sort((a, b) => {
            const dateCompare = (a.date || '').localeCompare(b.date || '');
            if (dateCompare !== 0) return isDateAsc ? dateCompare : -dateCompare;
            return (a.created || '').localeCompare(b.created || '');
        })
    ), [lifts, isDateAsc]);

    const yAxisDomain = useMemo(() => {
        const weights = sortedData.map((item) => Number(item.weight)).filter(Number.isFinite);
        if (weights.length === 0) return [0, 100];

        const min = Math.min(...weights);
        const max = Math.max(...weights);
        if (min === max) {
            const padding = Math.max(1, Math.ceil(max * 0.05));
            return [Math.max(0, Math.floor(min - padding)), Math.ceil(max + padding)];
        }

        const padding = Math.max(1, Math.ceil((max - min) * 0.1));
        return [Math.max(0, Math.floor(min - padding)), Math.ceil(max + padding)];
    }, [sortedData]);

    const formatDate = (value) => {
        const date = getLocalDate(value);
        return date && !Number.isNaN(date.getTime()) ? new Intl.DateTimeFormat(locale).format(date) : value;
    };

    return (
        <div className='weight-training-chart'>
            <Button
                iconName={isDateAsc ? ICONS.ARROW_UP : ICONS.ARROW_DOWN}
                onClick={() => setIsDateAsc((isAscending) => !isAscending)}
                text={t('date')}
                type='button'
            />
            <ResponsiveContainer width='100%' height={280}>
                <LineChart data={sortedData} margin={{ top: 12, right: 16, bottom: 8, left: 0 }}>
                    <Line type='monotone' dataKey='weight' name={`${t(trainingType === 'set' ? 'set_weight' : 'max_weight')} (kg)`} stroke='#8884d8' />
                    <CartesianGrid stroke='#ccc' />
                    <XAxis dataKey='date' tickFormatter={formatDate} minTickGap={20} />
                    <YAxis type='number' domain={yAxisDomain} />
                    <Tooltip labelFormatter={formatDate} formatter={(value) => [`${value} kg`, t(trainingType === 'set' ? 'set_weight' : 'max_weight')]} />
                    <Legend />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
