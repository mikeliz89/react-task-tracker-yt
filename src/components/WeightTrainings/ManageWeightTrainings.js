import { useCallback, useEffect, useState } from 'react';
import { ButtonGroup, Card, Col, Form, Row, Tab, Tabs } from 'react-bootstrap';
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
    updateToFirebaseById,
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

function MovementCard({ movement, trainingType, movements, t, tCommon, onLiftsChange }) {
    const { currentUser } = useAuth();
    const { i18n } = useTranslation();
    const [lifts, setLifts] = useState([]);
    const [weight, setWeight] = useState('');
    const [repetitions, setRepetitions] = useState('');
    const [isEditingName, setIsEditingName] = useState(false);
    const [editedName, setEditedName] = useState(movement.name);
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
        const numericRepetitions = Number(repetitions);
        if (!Number.isFinite(numericWeight) || numericWeight <= 0 || !date
            || (trainingType === 'set' && (!Number.isInteger(numericRepetitions) || numericRepetitions <= 0))) {
            showFailure(t(trainingType === 'set' ? 'validation_set_lift_required' : 'validation_max_lift_required'));
            return;
        }

        try {
            await pushToFirebaseById(DB.WEIGHT_TRAINING_LIFTS, movement.id, {
                weight: numericWeight,
                type: trainingType,
                ...(trainingType === 'set' ? { repetitions: numericRepetitions } : {}),
                date,
                created: getCurrentDateAsJson()
            });
            setWeight('');
            setRepetitions('');
            showSuccess(t(trainingType === 'set' ? 'set_weight_added' : 'lift_added'));
        } catch (error) {
            showFailure(tCommon('save_exception'));
            console.warn(error);
        }
    };

    const deleteLift = async (liftId) => {
        try {
            await removeFromFirebaseByIdAndSubId(DB.WEIGHT_TRAINING_LIFTS, movement.id, liftId);
            showSuccess(t(trainingType === 'set' ? 'set_weight_deleted' : 'lift_deleted'));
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

    const sortedLifts = lifts
        .filter((lift) => (lift.type || 'max') === trainingType)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const saveMovementName = async () => {
        const name = editedName.trim();
        if (!name) {
            showFailure(t('validation_movement_required'));
            return;
        }
        if (movements.some((item) => item.id !== movement.id && (item.name || '').trim().toLocaleLowerCase() === name.toLocaleLowerCase())) {
            showFailure(t('movement_already_exists'));
            return;
        }

        try {
            await updateToFirebaseById(DB.WEIGHT_TRAINING_EXERCISES, movement.id, {
                name,
                modified: getCurrentDateAsJson()
            });
            setIsEditingName(false);
            showSuccess(t('movement_name_updated'));
        } catch (error) {
            showFailure(tCommon('save_exception'));
            console.warn(error);
        }
    };

    return (
        <Card className='mb-3 weight-training-card'>
            <Card.Body>
                <Alert message={message} showMessage={showMessage} error={error} showError={showError} onClose={clearMessages} />
                <div className='d-flex justify-content-between align-items-center gap-2 mb-3 flex-wrap'>
                    {isEditingName ? (
                        <div className='d-flex align-items-center gap-2 flex-grow-1'>
                            <Form.Control
                                aria-label={t('movement_name')}
                                type='text'
                                value={editedName}
                                onChange={(event) => setEditedName(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') saveMovementName();
                                    if (event.key === 'Escape') {
                                        setEditedName(movement.name);
                                        setIsEditingName(false);
                                    }
                                }}
                            />
                            <Button className='btn btn-outline-primary btn-sm' type='button' text={tCommon('buttons.button_save')} onClick={saveMovementName} disableStyle={true} />
                            <Button className='btn btn-outline-secondary btn-sm' type='button' text={tCommon('buttons.button_close')} onClick={() => { setEditedName(movement.name); setIsEditingName(false); }} disableStyle={true} />
                        </div>
                    ) : (
                        <Card.Title className='mb-0'>{movement.name}</Card.Title>
                    )}
                    <div className='d-flex gap-2'>
                        {!isEditingName && <Button className='btn btn-outline-primary btn-sm' iconName={ICONS.EDIT} title={tCommon('buttons.button_edit')} onClick={() => { setEditedName(movement.name); setIsEditingName(true); }} disableStyle={true} />}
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
                </div>
                <Form onSubmit={addLift} className='mb-3 weight-training-lift-form'>
                    <Row className='align-items-end'>
                        <Col sm={trainingType === 'set' ? 3 : 4} className='mb-2'>
                            <Form.Label htmlFor={`weight-training-weight-${movement.id}`}>{t(trainingType === 'set' ? 'set_weight' : 'max_weight')} (kg)</Form.Label>
                            <Form.Control id={`weight-training-weight-${movement.id}`} type='number' min='0.1' step='0.1' value={weight} onChange={(event) => setWeight(event.target.value)} required />
                        </Col>
                        {trainingType === 'set' && (
                            <Col sm={3} className='mb-2'>
                                <Form.Label htmlFor={`weight-training-repetitions-${movement.id}`}>{t('repetitions')}</Form.Label>
                                <Form.Control id={`weight-training-repetitions-${movement.id}`} type='number' min='1' step='1' value={repetitions} onChange={(event) => setRepetitions(event.target.value)} required />
                            </Col>
                        )}
                        <Col sm={trainingType === 'set' ? 3 : 4} className='mb-2'>
                            <Form.Label htmlFor={`weight-training-date-${movement.id}`}>{t('date')}</Form.Label>
                            <LocalizedDatePicker
                                id={`weight-training-date-${movement.id}`}
                                label={t('date')}
                                value={date}
                                onChange={setDate}
                            />
                        </Col>
                        <Col sm={trainingType === 'set' ? 3 : 4} className='mb-2'>
                            <Button type='submit' className='btn btn-primary' text={t(trainingType === 'set' ? 'add_set_weight' : 'add_lift')} disableStyle={true} />
                        </Col>
                    </Row>
                </Form>
                {sortedLifts.length === 0 ? (
                    <p className='mb-0 weight-training-empty'>{t(trainingType === 'set' ? 'no_set_lifts' : 'no_lifts')}</p>
                ) : (
                    <>
                        <ul className='list-group weight-training-lift-list'>
                            {sortedLifts.map((lift) => (
                                <li key={lift.id} className='list-group-item d-flex justify-content-between align-items-center'>
                                    <span>{lift.weight} kg{trainingType === 'set' ? ` × ${lift.repetitions} ${t('repetitions_short')}` : ''} - {new Intl.DateTimeFormat(i18n.language).format(new Date(`${lift.date}T00:00:00`))}</span>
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
                        <WeightTrainingChart lifts={sortedLifts} trainingType={trainingType} />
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
    const [trainingType, setTrainingType] = useState('max');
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
    const movementSearch = movementName.trim().toLocaleLowerCase();
    const filteredMovements = movementSearch
        ? movements.filter((movement) => (movement.name || '').toLocaleLowerCase().includes(movementSearch))
        : movements;
    const hasExactMovement = movements.some((movement) => (movement.name || '').trim().toLocaleLowerCase() === movementSearch);
    const isCsvReady = movements.length > 0
        && movements.every((movement) => loadedLiftLists[movement.id])
        && hasLiftRows;

    const downloadCsv = () => {
        const rows = movements.flatMap((movement) => (
            [...(liftsByMovement[movement.id] || [])]
                .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
                .map((lift) => [
                    movement.name,
                    t((lift.type || 'max') === 'set' ? 'tab_set_weights' : 'tab_max_weights'),
                    Number(lift.weight).toLocaleString('fi-FI', { useGrouping: false, maximumFractionDigits: 2 }),
                    (lift.type || 'max') === 'set' ? lift.repetitions : '',
                    formatCsvDate(lift.date)
                ])
        ));
        const csvRows = [
            [t('csv_movement_name'), t('csv_type'), t('csv_weight'), t('csv_repetitions'), t('csv_date')],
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
        if (movements.some((movement) => (movement.name || '').trim().toLocaleLowerCase() === name.toLocaleLowerCase())) {
            showFailure(t('movement_already_exists'));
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
                        <Form.Label htmlFor='weight-training-movement-name'>{t('search_or_add_movement')}</Form.Label>
                        <Form.Control id='weight-training-movement-name' type='text' value={movementName} onChange={(event) => setMovementName(event.target.value)} placeholder={t('movement_placeholder')} required />
                    </Col>
                    <Col sm={4} className='mb-2'>
                        <Button type='submit' className='btn btn-primary' text={t('add_movement')} disabled={!movementSearch || hasExactMovement} disableStyle={true} />
                    </Col>
                </Row>
            </Form>
            {loading ? <p>{tCommon('loading')}</p> : movements.length === 0 ? (
                <p>{t('no_movements')}</p>
            ) : (
                <Tabs activeKey={trainingType} onSelect={(key) => key && setTrainingType(key)} className='mb-3' id='weight-training-tabs'>
                    <Tab eventKey='max' title={t('tab_max_weights')}>
                        {trainingType === 'max' && (filteredMovements.length === 0 ? <p>{t('no_matching_movements')}</p> : filteredMovements.map((movement) => (
                            <MovementCard key={movement.id} movement={movement} movements={movements} trainingType='max' t={t} tCommon={tCommon} onLiftsChange={updateMovementLifts} />
                        )))}
                    </Tab>
                    <Tab eventKey='set' title={t('tab_set_weights')}>
                        {trainingType === 'set' && (filteredMovements.length === 0 ? <p>{t('no_matching_movements')}</p> : filteredMovements.map((movement) => (
                            <MovementCard key={movement.id} movement={movement} movements={movements} trainingType='set' t={t} tCommon={tCommon} onLiftsChange={updateMovementLifts} />
                        )))}
                    </Tab>
                </Tabs>
            )}
        </PageContentWrapper>
    );
}
