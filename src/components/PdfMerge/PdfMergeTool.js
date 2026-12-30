import { useRef, useState } from 'react';
import { Alert, Button, Form, ListGroup } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

import { mergePdfFiles } from '../../utils/PdfMergeService';
import { ICONS, TRANSLATION } from '../../utils/Constants';
import PageContentWrapper from '../Site/PageContentWrapper';
import PageTitle from '../Site/PageTitle';

const MAX_FILENAME_LENGTH = 100;

export default function PdfMergeTool() {
    const { t } = useTranslation(TRANSLATION.DASHBOARD, { keyPrefix: TRANSLATION.DASHBOARD_BUTTONS });
    const fileInputRef = useRef(null);
    const [files, setFiles] = useState([]);
    const [isMerging, setIsMerging] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState('');
    const [fileName, setFileName] = useState('yhdistetty');

    const addFiles = (selectedFiles) => {
        const selected = Array.from(selectedFiles);
        const pdfFiles = selected.filter(file =>
            file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
        );
        setFiles(current => [...current, ...pdfFiles]);
        setError(pdfFiles.length === selected.length ? '' : t('pdf_merge_invalid_file'));
    };

    const moveFile = (index, direction) => {
        setFiles(current => {
            const next = [...current];
            const target = index + direction;
            if (target < 0 || target >= next.length) return current;
            [next[index], next[target]] = [next[target], next[index]];
            return next;
        });
    };

    const downloadMergedPdf = async (selectedFiles, outputName) => {
        const blob = await mergePdfFiles(selectedFiles);
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `${outputName}.pdf`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const mergeFiles = async () => {
        setError('');
        const trimmedFileName = fileName.trim();
        if (!trimmedFileName) {
            setError(t('pdf_merge_filename_required'));
            return;
        }
        if (trimmedFileName.length > MAX_FILENAME_LENGTH) {
            setError(t('pdf_merge_filename_too_long', { max: MAX_FILENAME_LENGTH }));
            return;
        }

        setIsMerging(true);
        try {
            const safeFileName = trimmedFileName.replace(/[<>:"/\\|?*]/g, '-').replace(/[. ]+$/g, '');
            await downloadMergedPdf(files, safeFileName || 'yhdistetty');
        } catch (mergeError) {
            setError(t('pdf_merge_failed'));
        } finally {
            setIsMerging(false);
        }
    };

    return (
        <PageContentWrapper>
            <PageTitle title={t('pdf_tools_title')} iconName={ICONS.GEAR} />
            <h4>{t('pdf_merge')}</h4>
            <p>{t('pdf_merge_description')}</p>
            <Alert variant="info">{t('pdf_merge_privacy_info')}</Alert>
            <Form.Group className="mb-3" controlId="pdf-merge-filename">
                <Form.Label>{t('pdf_merge_filename')}</Form.Label>
                <Form.Control
                    type="text"
                    value={fileName}
                    maxLength={MAX_FILENAME_LENGTH}
                    onChange={(event) => setFileName(event.target.value)}
                    aria-describedby="pdf-merge-filename-help"
                />
                <Form.Text id="pdf-merge-filename-help">
                    {t('pdf_merge_filename_limit', { max: MAX_FILENAME_LENGTH })} ({fileName.length}/{MAX_FILENAME_LENGTH})
                </Form.Text>
            </Form.Group>
            <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="d-none"
                onChange={(event) => {
                    addFiles(event.target.files);
                    event.target.value = '';
                }}
            />
            <div
                className={`pdf-merge-dropzone text-center rounded p-4 my-3${isDragging ? ' pdf-merge-dropzone-active' : ''}`}
                style={{ border: '2px dashed #9aa0a6', transition: 'background-color 120ms ease' }}
                onDragEnter={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
                }}
                onDrop={(event) => {
                    event.preventDefault();
                    setIsDragging(false);
                    addFiles(event.dataTransfer.files);
                }}
            >
                <p className="mb-2">{t('pdf_merge_drop_title')}</p>
                <p className="mb-3">{t('pdf_merge_or')}</p>
                <Button onClick={() => fileInputRef.current?.click()}>
                    {t('pdf_merge_choose_files')}
                </Button>
            </div>

            {files.length > 0 && (
                <ListGroup className="pdf-merge-file-list my-3">
                    {files.map((file, index) => (
                        <ListGroup.Item key={`${file.name}-${file.size}-${index}`} className="d-flex align-items-center gap-2 flex-wrap">
                            <span className="flex-grow-1">{index + 1}. {file.name}</span>
                            <Button size="sm" variant="outline-secondary" disabled={index === 0} onClick={() => moveFile(index, -1)} aria-label={t('pdf_merge_move_up')}>↑</Button>
                            <Button size="sm" variant="outline-secondary" disabled={index === files.length - 1} onClick={() => moveFile(index, 1)} aria-label={t('pdf_merge_move_down')}>↓</Button>
                            <Button size="sm" variant="outline-danger" onClick={() => setFiles(current => current.filter((_, fileIndex) => fileIndex !== index))}>
                                {t('pdf_merge_remove')}
                            </Button>
                        </ListGroup.Item>
                    ))}
                </ListGroup>
            )}

            {error && <p role="alert" className="text-danger">{error}</p>}
            <Button variant="success" disabled={files.length < 2 || isMerging} onClick={mergeFiles}>
                {isMerging ? t('pdf_merge_merging') : t('pdf_merge_action')}
            </Button>
        </PageContentWrapper>
    );
}
