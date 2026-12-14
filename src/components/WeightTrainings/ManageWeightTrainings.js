import { useCallback, useEffect, useState } from 'react';
import { ButtonGroup, Card, Col, Form, Row } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

import Alert from '../Alert';
import Button from '../Buttons/Button';
import GoBackButton from '../Buttons/GoBackButton';
import LocalizedDatePicker from '../Common/LocalizedDatePicker';
import PageContentWrapper from '../Site/PageContentWrapper';
import PageTitle from '../Site/PageTitle';
import WeightTrainingChart from './WeightTrainingChart';

import { useAuth } from '../../contexts/AuthContext';
import {
    pushToFirebase,
    pushToFirebaseById,
    removeFromFirebaseById,
    removeFromFirebaseByIdAndSubId,
    subscribeToFirebaseAsArray,
    subscribeToFirebaseChildAsArray
} from '../../datatier/datatier';
import { getCurrentDate, getCurrentDateAsJson } from '../../utils/DateTimeUtils';
import { DB, ICONS, TRANSLATION } from '../../utils/Constants';
import { useAlert } from '../Hooks/useAlert';

const escapeCsvValue = (value) => {
    const text = String(value ?? '');
    return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const formatCsvDate = (value) => {
    const [year, month, day] = String(value || '').split('-');
    return year && month && day ? `${day}.${month}.${year}` : value;
};

function MovementCard({ movement, t, tCommon, onLiftsChange }) {
    const { currentUser } = useAuth();
    const { i18n } = useTranslation();
    const [lifts, setLifts] = useState([]);
    const [weight, setWeight] = useState('');
    const [date, setDate] = useState(getCurrentDate);
    const { message, showMessage, error, showError, clearMessages, showSuccess, showFailure } = useAlert();

    useEffect(() => {
        if (!currentUser?.uid) {
            setLifts([]);
            onLiftsChange(movement.id, [], false);
            return undefined;
        }

        const unsubscribe = subscribeToFirebaseChildAsArray(DB.WEIGHT_TRAINING_LIFTS, movement.id, (items) => {
            setLifts(items);
            onLiftsChange(movement.id, items, true);
        });
        return () => {
            unsubscribe();
            onLiftsChange(movement.id, [], false);
        };
    }, [currentUser?.uid, movement.id, onLiftsChange]);

    const addLift = async (event) => {
        event.preventDefault();
        const numericWeight = Number(weight.replace(',', '.'));
        if (!Number.isFinite(numericWeight) || numericWeight <= 0 || !date) {
            showFailure(t('validation_lift_required'));
            return;
        }

        try {
            await pushToFirebaseById(DB.WEIGHT_TRAINING_LIFTS, movement.id, {
                weight: numericWeight,
                date,
                created: getCurrentDateAsJson()
            });
            setWeight('');
            showSuccess(t('lift_added'));
        } catch (error) {
            showFailure(tCommon('save_exception'));
            console.warn(error);
        }
    };

    const deleteLift = async (liftId) => {
        try {
            await removeFromFirebaseByIdAndSubId(DB.WEIGHT_TRAINING_LIFTS, movement.id, liftId);
            showSuccess(t('lift_deleted'));
        } catch (error) {
            showFailure(tCommon('save_exception'));
            console.warn(error);
        }
    };

    const deleteMovement = async () => {
        try {
            await Promise.all([
                removeFromFirebaseById(DB.WEIGHT_TRAINING_EXERCISES, movement.id),
                removeFromFirebaseById(DB.WEIGHT_TRAINING_LIFTS, movement.id)
            ]);
            showSuccess(t('movement_deleted'));
        } catch (error) {
            showFailure(tCommon('save_exception'));
            console.warn(error);
        }
    };

    const sortedLifts = [...lifts].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    return (
        <Card className='mb-3 weight-training-card'>
            <Card.Body>
                <Alert message={message} showMessage={showMessage} error={error} showError={showError} onClose={clearMessages} />
                <div className='d-flex justify-content-between align-items-center mb-3'>
                    <Card.Title className='mb-0'>{movement.name}</Card.Title>
                    <Button
                        className='btn btn-outline-danger btn-sm'
                        iconName={ICONS.DELETE}
                        title={tCommon('buttons.button_delete')}
                        onClick={() => {
                            if (window.confirm(tCommon('confirm.areyousure'))) {
                                deleteMovement();
                            }
                        }}
                        disableStyle={true}
                    />
                </div>
                <Form onSubmit={addLift} className='mb-3 weight-training-lift-form'>
                    <Row className='align-items-end'>
                        <Col sm={4} className='mb-2'>
                            <Form.Label htmlFor={`weight-training-weight-${movement.id}`}>{t('max_weight')} (kg)</Form.Label>
                            <Form.Control id={`weight-training-weight-${movement.id}`} type='number' min='0.1' step='0.1' value={weight} onChange={(event) => setWeight(event.target.value)} required />
                        </Col>
                        <Col sm={4} className='mb-2'>
                            <Form.Label htmlFor={`weight-training-date-${movement.id}`}>{t('date')}</Form.Label>
                            <LocalizedDatePicker
                                id={`weight-training-date-${movement.id}`}
                                label={t('date')}
                                value={date}
                                onChange={setDate}
                            />
                        </Col>
                        <Col sm={4} className='mb-2'>
                            <Button type='submit' className='btn btn-primary' text={t('add_lift')} disableStyle={true} />
                        </Col>
                    </Row>
                </Form>
                {sortedLifts.length === 0 ? (
                    <p className='mb-0 text-muted'>{t('no_lifts')}</p>
                ) : (
                    <>
                        <ul className='list-group weight-training-lift-list'>
                            {sortedLifts.map((lift) => (
                                <li key={lift.id} className='list-group-item d-flex justify-content-between align-items-center'>
                                    <span>{lift.weight} kg - {new Intl.DateTimeFormat(i18n.language).format(new Date(`${lift.date}T00:00:00`))}</span>
                                    <Button
                                        className='btn btn-outline-danger btn-sm'
                                        iconName={ICONS.DELETE}
                                        title={tCommon('buttons.button_delete')}
                                        onClick={() => {
                                            if (window.confirm(tCommon('confirm.areyousure'))) deleteLift(lift.id);
                                        }}
                                        disableStyle={true}
                                    />
                                </li>
                            ))}
                        </ul>
                        <WeightTrainingChart lifts={sortedLifts} />
                    </>
                )}
            </Card.Body>
        </Card>
    );
}

export default function ManageWeightTrainings() {
    const { t } = useTranslation(TRANSLATION.TRANSLATION, { keyPrefix: 'weighttrainings' });
    const { t: tCommon } = useTranslation(TRANSLATION.COMMON, { keyPrefix: TRANSLATION.COMMON });
    const { currentUser } = useAuth();
    const [movements, setMovements] = useState([]);
    const [liftsByMovement, setLiftsByMovement] = useState({});
    const [loadedLiftLists, setLoadedLiftLists] = useState({});
    const [movementName, setMovementName] = useState('');
    const [loading, setLoading] = useState(true);
    const { message, showMessage, error, showError, clearMessages, showSuccess, showFailure } = useAlert();

    const updateMovementLifts = useCallback((movementId, items, isLoaded) => {
        setLiftsByMovement((current) => {
            const next = { ...current };
            if (!isLoaded) {
                delete next[movementId];
            } else {
                next[movementId] = items;
            }
            return next;
        });
        setLoadedLiftLists((current) => {
            const next = { ...current };
            if (isLoaded) next[movementId] = true;
            else delete next[movementId];
            return next;
        });
    }, []);

    const hasLiftRows = movements.some((movement) => (liftsByMovement[movement.id] || []).length > 0);
    const isCsvReady = movements.length > 0
        && movements.every((movement) => loadedLiftLists[movement.id])
        && hasLiftRows;

    const downloadCsv = () => {
        const rows = movements.flatMap((movement) => (
            [...(liftsByMovement[movement.id] || [])]
                .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
                .map((lift) => [
                    movement.name,
                    Number(lift.weight).toLocaleString('fi-FI', { useGrouping: false, maximumFractionDigits: 2 }),
                    formatCsvDate(lift.date)
                ])
        ));
        const csvRows = [
            [t('csv_movement_name'), t('csv_max_weight'), t('csv_date')],
            ...rows
        ].map((row) => `${row.map(escapeCsvValue).join(';')};`);
        const csv = `\uFEFF${csvRows.join('\r\n')}`;
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'weight-training.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    useEffect(() => {
        if (!currentUser?.uid) {
            setMovements([]);
            setLoading(false);
            return undefined;
        }

        setLoading(true);
        return subscribeToFirebaseAsArray(DB.WEIGHT_TRAINING_EXERCISES, (items) => {
            setMovements(items.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
            setLoading(false);
        });
    }, [currentUser?.uid]);

    const addMovement = async (event) => {
        event.preventDefault();
        const name = movementName.trim();
        if (!name) {
            showFailure(t('validation_movement_required'));
            return;
        }

        try {
            await pushToFirebase(DB.WEIGHT_TRAINING_EXERCISES, {
                name,
                created: getCurrentDateAsJson(),
                createdBy: currentUser?.email || ''
            });
            setMovementName('');
            showSuccess(tCommon('save_success'));
        } catch (error) {
            showFailure(tCommon('save_exception'));
            console.warn(error);
        }
    };

    return (
        <PageContentWrapper>
            <PageTitle title={t('title')} iconName={ICONS.DUMBBELL} />
            <Row className='mb-3'><ButtonGroup>
                <GoBackButton />
                <Button type='button' className='btn btn-outline-primary' text={t('download_csv')} onClick={downloadCsv} disabled={!isCsvReady} disableStyle={true} />
            </ButtonGroup></Row>
            <Alert message={message} showMessage={showMessage} error={error} showError={showError} onClose={clearMessages} />
            <Form onSubmit={addMovement} className='mb-4 weight-training-movement-form'>
                <Row className='align-items-end'>
                    <Col sm={8} className='mb-2'>
                        <Form.Label htmlFor='weight-training-movement-name'>{t('movement_name')}</Form.Label>
                        <Form.Control id='weight-training-movement-name' type='text' value={movementName} onChange={(event) => setMovementName(event.target.value)} placeholder={t('movement_placeholder')} required />
                    </Col>
                    <Col sm={4} className='mb-2'>
                        <Button type='submit' className='btn btn-primary' text={t('add_movement')} disableStyle={true} />
                    </Col>
                </Row>
            </Form>
            {loading ? <p>{tCommon('loading')}</p> : movements.length === 0 ? (
                <p>{t('no_movements')}</p>
            ) : movements.map((movement) => (
                <MovementCard key={movement.id} movement={movement} t={t} tCommon={tCommon} onLiftsChange={updateMovementLifts} />
            ))}
        </PageContentWrapper>
    );
}
