import PropTypes from 'prop-types';
import { Col, Row } from 'react-bootstrap';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import { useAuth } from '../../contexts/AuthContext';
import { NAVIGATION, ICONS, TRANSLATION } from '../../utils/Constants';
import { isOnlineUsersPreviewEnabled } from '../../utils/SuperAdminUtils';
import Button from '../Buttons/Button';

import HeaderNotifications from './HeaderNotifications';
import HeaderQuickActions from './HeaderQuickActions';
import LeftWrapper from './LeftWrapper';
import Logo from './Logo';
import RightWrapper from './RightWrapper';

export default function Header() {
    const navigate = useNavigate();
    const location = useLocation();
    const { currentUser, isSuperAdmin } = useAuth();
    const { t } = useTranslation(TRANSLATION.TRANSLATION, { keyPrefix: 'superadmin' });

    const navigateToProfile = () => {
        if (location.pathname !== NAVIGATION.MANAGE_MY_PROFILE) {
            navigate(NAVIGATION.MANAGE_MY_PROFILE);
        }
    };

    return (
        <div className="headerContainer">
            <Row className="align-items-center">
                <Col>
                    <LeftWrapper>
                        <Logo />
                    </LeftWrapper>
                </Col>
                <Col>
                    <RightWrapper>
                        {currentUser && (
                            <span style={{ whiteSpace: 'nowrap' }}>
                                {currentUser.email}
                            </span>
                        )}
                        {(isSuperAdmin || isOnlineUsersPreviewEnabled()) && (
                            <Button
                                iconName={ICONS.USER_ALT}
                                text={t('online_users')}
                                title={t('online_users')}
                                className='btn btn-outline-primary btn-sm'
                                onClick={() => navigate(NAVIGATION.SUPERADMIN_ONLINE_USERS)}
                                disableStyle={true}
                            />
                        )}
                        <HeaderQuickActions />
                        {currentUser && <HeaderNotifications />}
                        {currentUser && <Button iconName={ICONS.GEAR} onClick={navigateToProfile} />}
                    </RightWrapper>
                </Col>
            </Row>
        </div>
    );
}

Header.defaultProps = {
    title: 'default header title',
};

Header.propTypes = {
    title: PropTypes.string.isRequired,
};
