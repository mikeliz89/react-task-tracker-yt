import { useEffect, useState } from 'react';
import { Button, Col, Form, Row } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

import { subscribeToFirebaseById, updateToFirebaseById } from '../../datatier/datatier';
import { DB, TRANSLATION } from '../../utils/Constants';
import { useAuth } from '../../contexts/AuthContext';

const EMPTY_PRESSURES = {
    frontLeft: '',
    frontRight: '',
    rearLeft: '',
    rearRight: ''
};

export default function CarTirePressures({ carId }) {
    const { t } = useTranslation(TRANSLATION.TRANSLATION, { keyPrefix: TRANSLATION.CAR });
    const { t: tCommon } = useTranslation(TRANSLATION.COMMON, { keyPrefix: TRANSLATION.COMMON });
    const { currentUser } = useAuth();
    const [pressures, setPressures] = useState(EMPTY_PRESSURES);
    const [saveMessage, setSaveMessage] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!carId || !currentUser?.uid) return undefined;

        const unsubscribe = subscribeToFirebaseById(DB.CAR_TIRE_PRESSURES, carId, (snapshot) => {
            setPressures({ ...EMPTY_PRESSURES, ...(snapshot.val() || {}) });
        });
        return unsubscribe;
    }, [carId, currentUser?.uid]);

    const updatePressure = (key, value) => {
        setPressures(current => ({ ...current, [key]: value }));
        setSaveMessage('');
    };

    const savePressures = async (event) => {
        event.preventDefault();
        setSaving(true);
        setSaveMessage('');
        try {
            const toNumberOrNull = (value) => value === '' ? null : Number(value);
            const values = {
                frontLeft: toNumberOrNull(pressures.frontLeft),
                frontRight: toNumberOrNull(pressures.frontRight),
                rearLeft: toNumberOrNull(pressures.rearLeft),
                rearRight: toNumberOrNull(pressures.rearRight)
            };
            await updateToFirebaseById(DB.CAR_TIRE_PRESSURES, carId, values);
            setSaveMessage(t('tire_pressures_saved'));
        } catch (error) {
            setSaveMessage(t('save_exception'));
        } finally {
            setSaving(false);
        }
    };

    const tireFields = [
        ['frontLeft', 'tire_front_left'],
        ['frontRight', 'tire_front_right'],
        ['rearLeft', 'tire_rear_left'],
        ['rearRight', 'tire_rear_right']
    ];

    return (
        <Form onSubmit={savePressures} className="mt-3">
            <p>{t('tire_pressures_description')}</p>
            <Row>
                {tireFields.map(([key, labelKey]) => (
                    <Col key={key} md={6} className="mb-3">
                        <Form.Group controlId={`tire-pressure-${key}`}>
                            <Form.Label>{t(labelKey)}</Form.Label>
                            <div className="d-flex align-items-center gap-2">
                                <Form.Control
                                    type="number"
                                    min="0"
                                    max="10"
                                    step="0.1"
                                    value={pressures[key]}
                                    onChange={(event) => updatePressure(key, event.target.value)}
                                />
                                <span>bar</span>
                            </div>
                        </Form.Group>
                    </Col>
                ))}
            </Row>
            <Button type="submit" disabled={saving}>
                {saving ? t('tire_pressures_saving') : tCommon('buttons.button_save')}
            </Button>
            {saveMessage && <p className="mt-2" role="status">{saveMessage}</p>}
        </Form>
    );
}
