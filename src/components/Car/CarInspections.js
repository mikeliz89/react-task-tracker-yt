import i18n from 'i18next';
import { useState } from 'react';
import { Button, Card, Form } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

import { pushToFirebase, removeFromFirebaseById, updateToFirebaseById } from '../../datatier/datatier';
import { useAuth } from '../../contexts/AuthContext';
import { getCurrentDate, getCurrentDateAsJson, getJsonAsDateString } from '../../utils/DateTimeUtils';
import { DB, TRANSLATION } from '../../utils/Constants';
import useFetch from '../Hooks/useFetch';
import LocalizedDatePicker from '../Common/LocalizedDatePicker';

export default function CarInspections({ carId }) {
    const { t } = useTranslation(TRANSLATION.TRANSLATION, { keyPrefix: TRANSLATION.CAR });
    const { t: tCommon } = useTranslation(TRANSLATION.COMMON, { keyPrefix: TRANSLATION.COMMON });
    const { currentUser } = useAuth();
    const inspectionsPath = `${DB.CAR_INSPECTIONS}/${carId}`;
    const { data } = useFetch(inspectionsPath);
    const inspections = Array.isArray(data) ? [...data].sort((a, b) => (b.inspectionDate || '').localeCompare(a.inspectionDate || '')) : [];

    const [inspectionDate, setInspectionDate] = useState(getCurrentDate());
    const [nextInspectionDate, setNextInspectionDate] = useState('');
    const [meterKilometers, setMeterKilometers] = useState('');
    const [note, setNote] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [editingId, setEditingId] = useState(null);

    const clearForm = () => {
        setEditingId(null);
        setInspectionDate(getCurrentDate());
        setNextInspectionDate('');
        setMeterKilometers('');
        setNote('');
    };

    const addInspection = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSuccess('');
        try {
            const inspection = {
                inspectionDate,
                nextInspectionDate,
                meterKilometers: meterKilometers === '' ? '' : Number(meterKilometers),
                note
            };
            if (editingId) {
                await updateToFirebaseById(inspectionsPath, editingId, {
                    ...inspection,
                    modified: getCurrentDateAsJson()
                });
            } else {
                await pushToFirebase(inspectionsPath, {
                    ...inspection,
                    created: getCurrentDateAsJson(),
                    createdBy: currentUser?.email || ''
                });
            }
            setSuccess(t('inspection_saved'));
            clearForm();
        } catch (saveError) {
            setError(t('save_exception'));
        } finally {
            setSaving(false);
        }
    };

    const deleteInspection = async (id) => {
        if (window.confirm(tCommon('confirm.areyousure'))) {
            await removeFromFirebaseById(inspectionsPath, id);
            if (editingId === id) clearForm();
        }
    };

    const editInspection = (inspection) => {
        setEditingId(inspection.id);
        setInspectionDate(inspection.inspectionDate || getCurrentDate());
        setNextInspectionDate(inspection.nextInspectionDate || '');
        setMeterKilometers(inspection.meterKilometers == null ? '' : String(inspection.meterKilometers));
        setNote(inspection.note || '');
        setError('');
        setSuccess('');
    };

    return (
        <div className="mt-3">
            <h4>{t('inspections')}</h4>
            <Form onSubmit={addInspection} className="mb-4">
                <Form.Group className="mb-3" controlId="carInspectionDate">
                    <Form.Label>{t('inspection_date')}</Form.Label>
                    <LocalizedDatePicker id="carInspectionDate" value={inspectionDate} onChange={setInspectionDate} localeOverride="fi-FI" />
                </Form.Group>
                <Form.Group className="mb-3" controlId="carNextInspectionDate">
                    <Form.Label>{t('next_inspection_date')}</Form.Label>
                    <LocalizedDatePicker id="carNextInspectionDate" value={nextInspectionDate} onChange={setNextInspectionDate} localeOverride="fi-FI" />
                </Form.Group>
                <Form.Group className="mb-3" controlId="carInspectionKilometers">
                    <Form.Label>{t('meter_kilometers')}</Form.Label>
                    <Form.Control type="number" min="0" step="1" value={meterKilometers} onChange={(event) => setMeterKilometers(event.target.value)} />
                </Form.Group>
                <Form.Group className="mb-3" controlId="carInspectionNote">
                    <Form.Label>{t('text')}</Form.Label>
                    <Form.Control as="textarea" rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
                </Form.Group>
                {error && <p className="text-danger" role="alert">{error}</p>}
                {success && <p className="text-success" role="status">{success}</p>}
                <Button type="submit" disabled={saving || !inspectionDate}>
                    {saving ? t('inspection_saving') : editingId ? tCommon('buttons.button_save') : t('add_inspection')}
                </Button>
                {editingId && <Button className="ms-2" variant="secondary" type="button" onClick={clearForm}>{tCommon('buttons.button_close')}</Button>}
            </Form>

            {inspections.length === 0 ? (
                <p>{t('no_inspections')}</p>
            ) : inspections.map((inspection) => (
                <Card key={inspection.id} className="mb-2">
                    <Card.Body>
                        <div className="d-flex justify-content-between align-items-start gap-3">
                            <div>
                                <Card.Title>{t('inspection_date')}: {getJsonAsDateString(inspection.inspectionDate, i18n.language)}</Card.Title>
                                {inspection.nextInspectionDate && <p className="mb-1">{t('next_inspection_date')}: {getJsonAsDateString(inspection.nextInspectionDate, i18n.language)}</p>}
                                {inspection.meterKilometers !== '' && inspection.meterKilometers != null && <p className="mb-1">{t('meter_kilometers')}: {inspection.meterKilometers} km</p>}
                                {inspection.note && <p className="mb-0">{inspection.note}</p>}
                            </div>
                            <div className="d-flex gap-2">
                                <Button variant="outline-primary" size="sm" onClick={() => editInspection(inspection)}>
                                    {tCommon('buttons.button_edit')}
                                </Button>
                                <Button className="car-inspection-delete-button" variant="outline-danger" size="sm" onClick={() => deleteInspection(inspection.id)}>
                                    {tCommon('buttons.button_delete')}
                                </Button>
                            </div>
                        </div>
                    </Card.Body>
                </Card>
            ))}
        </div>
    );
}
