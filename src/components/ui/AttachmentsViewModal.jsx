import MotionModal from '../cinematic/MotionModal';
import Button from './Button';
import AttachmentManager from './AttachmentManager';

// Read-only list of a record's files (open the record's edit form to add or remove files).
export default function AttachmentsViewModal({ open, title, subtitle, attachments = [], fetchBlob, onClose }) {
  return (
    <MotionModal
      open={open}
      onClose={onClose}
      size="lg"
      title={title}
      subtitle={subtitle}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <AttachmentManager readOnly title="Attachments" existing={attachments} fetchBlob={fetchBlob} emptyText="No files attached." />
    </MotionModal>
  );
}
