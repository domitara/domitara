import { useRef, useState } from 'react';
import {
  Paper,
  Title,
  Text,
  Button,
  Group,
  Stack,
  TextInput,
  Textarea,
  Select,
  MultiSelect,
  NumberInput,
  Switch,
  Collapse,
  SegmentedControl,
  SimpleGrid,
  Alert,
  ActionIcon,
  UnstyledButton,
} from '@mantine/core';
import {
  IconChevronDown,
  IconChevronRight,
  IconUpload,
  IconPlus,
  IconX,
  IconAlertCircle,
  IconRefresh,
} from '@tabler/icons-react';
import { useNavigate } from '@tanstack/react-router';
import {
  useLocations,
  useLabels,
  useCreateLocation,
  useCreateLabel,
  useCreateItem,
  useUploadPhoto,
} from '../api/queries';
import type { CustomField } from '../api/types';
import { getLocationChain, slugify } from '../utils';

function generateAssetId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'DT-';
  for (let i = 0; i < 6; i++) result += chars[Math.floor(Math.random() * chars.length)];
  return result;
}

const LABEL_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#84cc16',
  '#f97316',
  '#64748b',
];

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_SIZE = 10 * 1024 * 1024;

const linkBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  marginTop: 6,
  padding: '2px 0',
  border: 0,
  background: 'transparent',
  cursor: 'pointer',
  fontSize: 12,
  color: 'var(--dt-blue-7)',
  fontWeight: 500,
};

export function AddItemScreen() {
  const navigate = useNavigate();

  const { data: locations = [] } = useLocations();
  const { data: labels = [] } = useLabels();
  const createItem = useCreateItem();
  const uploadPhoto = useUploadPhoto();
  const createLocation = useCreateLocation();
  const createLabel = useCreateLabel();

  // Basics
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const [photos, setPhotos] = useState<File[]>([]);
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedItemId, setSavedItemId] = useState<string>();

  // Organization
  const [locationId, setLocationId] = useState<string | null>(null);
  const [labelIds, setLabelIds] = useState<string[]>([]);
  const [status, setStatus] = useState<'owned' | 'loaned' | 'missing'>('owned');
  const [tier, setTier] = useState<'quick' | 'full'>('full');
  const [gridCell, setGridCell] = useState<string | null>(null);

  // Custom fields
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [showNewField, setShowNewField] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');

  // Product details
  const [manufacturer, setManufacturer] = useState('');
  const [model, setModel] = useState('');
  const [serial, setSerial] = useState('');
  const [quantity, setQuantity] = useState<number | string>(1);

  // Purchase & value
  const [purchasePrice, setPurchasePrice] = useState<number | string>('');
  const [purchasedAt, setPurchasedAt] = useState('');
  const [warranty, setWarranty] = useState('');
  const [warrantyExpiresAt, setWarrantyExpiresAt] = useState('');
  const [insured, setInsured] = useState(false);

  // Asset ID
  const [assetId, setAssetId] = useState(() => generateAssetId());

  // Notes
  const [notes, setNotes] = useState('');

  // Collapsible sections
  const [showDetails, setShowDetails] = useState(false);
  const [showPurchase, setShowPurchase] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  // Inline create — location
  const [showNewLoc, setShowNewLoc] = useState(false);
  const [newLocName, setNewLocName] = useState('');
  const [newLocParent, setNewLocParent] = useState<string | null>(null);

  // Inline create — label
  const [showNewLabel, setShowNewLabel] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);

  // Validation / error
  const [nameError, setNameError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const locationOptions = locations.map((loc) => {
    const chain = getLocationChain(locations, loc.id);
    return { value: loc.id, label: chain.map((l) => l.name).join(' › ') };
  });

  const labelOptions = labels.map((l) => ({ value: l.id, label: l.name, color: l.color }));

  const selectedLocation = locations.find((l) => l.id === locationId);
  const isGridContainer = !!(
    selectedLocation?.location_type === 'container' &&
    selectedLocation.grid_rows &&
    selectedLocation.grid_cols
  );
  const cellOptions =
    isGridContainer && selectedLocation
      ? Array.from({ length: selectedLocation.grid_rows! }).flatMap((_, r) =>
          Array.from({ length: selectedLocation.grid_cols! }).map((_, c) => ({
            value: `${r},${c}`,
            label: `Row ${r + 1}, Col ${c + 1}`,
          }))
        )
      : [];

  function handleLocationChange(id: string | null) {
    setLocationId(id);
    const loc = locations.find((l) => l.id === id);
    if (!(loc?.location_type === 'container' && loc.grid_rows && loc.grid_cols)) {
      setGridCell(null);
    }
  }

  function handleAddCustomField() {
    if (!newFieldLabel.trim()) return;
    setCustomFields((prev) => [
      ...prev,
      {
        key: slugify(newFieldLabel),
        label: newFieldLabel.trim(),
        value: newFieldValue.trim() || null,
        value_type: 'text',
        unit: null,
      },
    ]);
    setShowNewField(false);
    setNewFieldLabel('');
    setNewFieldValue('');
  }

  async function handleCreateLocation() {
    if (!newLocName.trim()) return;
    try {
      const loc = await createLocation.mutateAsync({
        name: newLocName.trim(),
        parent_id: newLocParent ?? undefined,
      });
      setLocationId(loc.id);
      setShowNewLoc(false);
      setNewLocName('');
      setNewLocParent(null);
    } catch {
      // location create errors surface in the mutation's error state
    }
  }

  async function handleCreateLabel() {
    if (!newLabelName.trim()) return;
    try {
      const label = await createLabel.mutateAsync({
        name: newLabelName.trim(),
        color: newLabelColor,
      });
      setLabelIds((prev) => [...prev, label.id]);
      setShowNewLabel(false);
      setNewLabelName('');
      setNewLabelColor(LABEL_COLORS[0]);
    } catch {
      // label create errors surface in the mutation's error state
    }
  }

  function addPhotos(files: FileList) {
    if (saving.current || !files.length) return;
    const accepted: File[] = [];
    const errors: string[] = [];
    for (const file of Array.from(files)) {
      const supported = file.type
        ? PHOTO_TYPES.includes(file.type)
        : /\.(jpe?g|png|webp)$/i.test(file.name);
      if (!supported) {
        errors.push(`${file.name}: Use a JPEG, PNG or WebP image.`);
      } else if (file.size > MAX_PHOTO_SIZE) {
        errors.push(`${file.name}: Photos must be 10 MB or smaller.`);
      } else {
        accepted.push(file);
      }
    }
    setPhotos((current) => [...current, ...accepted]);
    setPhotoErrors(errors);
  }

  async function uploadSelectedPhotos(itemId: string) {
    const failed: File[] = [];
    const errors: string[] = [];
    // Upload in selection order so the first successful photo becomes the cover.
    for (const file of photos) {
      try {
        await uploadPhoto.mutateAsync({ itemId, file });
      } catch (error) {
        failed.push(file);
        errors.push(`${file.name}: ${error instanceof Error ? error.message : 'Upload failed.'}`);
      }
    }
    setPhotos(failed);
    setPhotoErrors(errors);
    if (!failed.length) {
      await navigate({ to: '/items/$itemId', params: { itemId } });
    }
  }

  async function handleSubmit() {
    if (saving.current) return;
    if (!name.trim()) {
      setNameError('Name is required');
      return;
    }
    setNameError('');
    setSubmitError('');
    saving.current = true;
    setIsSaving(true);
    const [gridRow, gridCol] = gridCell ? gridCell.split(',').map(Number) : [undefined, undefined];
    try {
      if (savedItemId) {
        await uploadSelectedPhotos(savedItemId);
        return;
      }
      const item = await createItem.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        location_id: locationId ?? undefined,
        status,
        manufacturer: manufacturer.trim() || undefined,
        model: model.trim() || undefined,
        serial: serial.trim() || undefined,
        purchase_price: typeof purchasePrice === 'number' ? purchasePrice : undefined,
        purchased_at: purchasedAt || undefined,
        warranty: warranty.trim() || undefined,
        warranty_expires_at: warrantyExpiresAt || undefined,
        insured,
        notes: notes.trim() || undefined,
        asset_id: assetId.trim() || null,
        label_ids: labelIds,
        tier,
        grid_row: gridRow,
        grid_col: gridCol,
        custom_fields: customFields,
      });
      setPhotoErrors([]);
      setSavedItemId(item.id);
      await uploadSelectedPhotos(item.id);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to save item. Please try again.';
      setSubmitError(msg);
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  if (savedItemId && photoErrors.length > 0) {
    return (
      <Stack gap={14}>
        <Title order={1}>Item saved</Title>
        <Alert
          icon={<IconAlertCircle size={16} />}
          color="red"
          title="Some photos could not be uploaded"
        >
          {submitError && <Text size="sm">{submitError}</Text>}
          {photoErrors.map((error, index) => (
            <Text key={index} size="sm">
              {error}
            </Text>
          ))}
        </Alert>
        <Group>
          <Button onClick={handleSubmit} loading={isSaving}>
            Retry photo uploads
          </Button>
          <Button
            variant="default"
            disabled={isSaving}
            onClick={() => navigate({ to: '/items/$itemId', params: { itemId: savedItemId } })}
          >
            View item
          </Button>
        </Group>
      </Stack>
    );
  }

  return (
    <Stack gap={14}>
      {/* Breadcrumb */}
      <Group gap={4} style={{ fontSize: 13, color: 'var(--dt-fg-3)' }}>
        <button
          disabled={isSaving}
          style={{
            background: 'none',
            border: 0,
            cursor: 'pointer',
            color: 'var(--dt-fg-2)',
            fontSize: 13,
          }}
          onClick={() => navigate({ to: '/items' })}
        >
          All items
        </button>
        <span>/</span>
        <span style={{ color: 'var(--dt-fg-1)', fontWeight: 500 }}>Add item</span>
      </Group>

      {/* Title + top actions */}
      <Group justify="space-between" align="flex-start">
        <Title order={1} style={{ fontSize: '1.75rem' }}>
          Add item
        </Title>
        <Group gap={8}>
          <Button variant="default" disabled={isSaving} onClick={() => navigate({ to: '/items' })}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={isSaving}>
            Save item
          </Button>
        </Group>
      </Group>

      {submitError && (
        <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light">
          {submitError}
        </Alert>
      )}

      {/* ── BASICS ─────────────────────────────────────────────── */}
      <Paper withBorder p={20} radius="md">
        <Text fw={700} size="xs" tt="uppercase" lts="0.06em" c="dimmed" mb={14}>
          Basics
        </Text>
        <Stack gap={14}>
          <TextInput
            label="Name"
            required
            placeholder="e.g. KitchenAid Stand Mixer"
            value={name}
            onChange={(e) => {
              setName(e.currentTarget.value);
              if (nameError) setNameError('');
            }}
            error={nameError}
          />
          <Textarea
            label="Description"
            placeholder="What is it? Any helpful context…"
            value={description}
            onChange={(e) => setDescription(e.currentTarget.value)}
            autosize
            minRows={2}
          />
          <TextInput
            label="Asset ID"
            placeholder="e.g. DT-A1B2C3"
            value={assetId}
            onChange={(e) => setAssetId(e.currentTarget.value)}
            classNames={{ input: 'mono' }}
            rightSection={
              <ActionIcon
                variant="subtle"
                color="gray"
                onClick={() => setAssetId(generateAssetId())}
              >
                <IconRefresh size={14} />
              </ActionIcon>
            }
          />
          <div>
            <Text size="sm" fw={500} mb={6}>
              Photos
            </Text>
            <UnstyledButton
              type="button"
              disabled={isSaving}
              onClick={() => photoInput.current?.click()}
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes('Files')) return;
                e.preventDefault();
                setDragOver(!isSaving);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                addPhotos(e.dataTransfer.files);
              }}
              style={{
                width: '100%',
                padding: '28px 16px',
                textAlign: 'center',
                border: `2px dashed ${dragOver ? 'var(--mantine-color-blue-5)' : 'var(--dt-border)'}`,
                borderRadius: 8,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                cursor: isSaving ? 'default' : 'pointer',
                background: 'var(--dt-gray-0)',
              }}
            >
              <IconUpload size={24} color="var(--dt-gray-5)" />
              <Text component="span" size="sm" fw={600}>
                Add photos
              </Text>
              <Text component="span" size="xs" c="dimmed">
                Drop photos here or click to browse. JPEG, PNG or WebP up to 10 MB each.
              </Text>
            </UnstyledButton>
            <input
              ref={photoInput}
              type="file"
              accept={PHOTO_TYPES.join(',')}
              multiple
              hidden
              disabled={isSaving}
              onChange={(e) => {
                if (e.currentTarget.files) addPhotos(e.currentTarget.files);
                e.currentTarget.value = '';
              }}
            />
            {photos.length > 0 && (
              <Stack gap={4} mt={8}>
                {photos.map((photo, index) => (
                  <Group key={index} justify="space-between" wrap="nowrap">
                    <Text size="sm" truncate>
                      {photo.name}
                    </Text>
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      aria-label={`Remove ${photo.name}`}
                      disabled={isSaving}
                      onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  </Group>
                ))}
              </Stack>
            )}
            {photoErrors.length > 0 && (
              <Stack gap={4} mt={8} role="alert">
                {photoErrors.map((error, index) => (
                  <Text key={index} size="sm" c="red">
                    {error}
                  </Text>
                ))}
              </Stack>
            )}
          </div>
        </Stack>
      </Paper>

      {/* ── ORGANIZATION ───────────────────────────────────────── */}
      <Paper withBorder p={20} radius="md">
        <Text fw={700} size="xs" tt="uppercase" lts="0.06em" c="dimmed" mb={14}>
          Organization
        </Text>
        <Stack gap={14}>
          {/* Location */}
          <div>
            <Select
              label="Location"
              placeholder="Where is this stored?"
              searchable
              clearable
              data={locationOptions}
              value={locationId}
              onChange={handleLocationChange}
            />
            {isGridContainer && (
              <Select
                label="Cell"
                placeholder="Choose a cell (optional)"
                mt={8}
                data={cellOptions}
                value={gridCell}
                onChange={setGridCell}
                clearable
              />
            )}
            {!showNewLoc ? (
              <button type="button" style={linkBtnStyle} onClick={() => setShowNewLoc(true)}>
                <IconPlus size={12} />
                New location
              </button>
            ) : (
              <Paper
                withBorder
                p={12}
                mt={8}
                radius="sm"
                style={{ background: 'var(--dt-gray-0)' }}
              >
                <Text size="xs" fw={700} tt="uppercase" lts="0.06em" c="dimmed" mb={10}>
                  New location
                </Text>
                <Group gap={8} align="flex-end">
                  <TextInput
                    label="Name"
                    placeholder="e.g. Garage · Shelf A"
                    value={newLocName}
                    onChange={(e) => setNewLocName(e.currentTarget.value)}
                    style={{ flex: 1 }}
                    size="sm"
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateLocation()}
                  />
                  <Select
                    label="Parent (optional)"
                    placeholder="Top-level"
                    clearable
                    searchable
                    data={locationOptions}
                    value={newLocParent}
                    onChange={setNewLocParent}
                    style={{ flex: 1 }}
                    size="sm"
                  />
                  <Button
                    size="sm"
                    onClick={handleCreateLocation}
                    loading={createLocation.isPending}
                    mb={1}
                  >
                    Create
                  </Button>
                  <ActionIcon
                    variant="default"
                    size={36}
                    mb={1}
                    onClick={() => {
                      setShowNewLoc(false);
                      setNewLocName('');
                      setNewLocParent(null);
                    }}
                  >
                    <IconX size={14} />
                  </ActionIcon>
                </Group>
              </Paper>
            )}
          </div>

          {/* Labels */}
          <div>
            <MultiSelect
              label="Labels"
              placeholder={labelIds.length === 0 ? 'Add labels…' : undefined}
              searchable
              data={labelOptions}
              value={labelIds}
              onChange={setLabelIds}
              renderOption={({ option }) => (
                <Group gap={8}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: (option as { value: string; label: string; color: string }).color,
                      flexShrink: 0,
                    }}
                  />
                  {option.label}
                </Group>
              )}
            />
            {!showNewLabel ? (
              <button type="button" style={linkBtnStyle} onClick={() => setShowNewLabel(true)}>
                <IconPlus size={12} />
                New label
              </button>
            ) : (
              <Paper
                withBorder
                p={12}
                mt={8}
                radius="sm"
                style={{ background: 'var(--dt-gray-0)' }}
              >
                <Text size="xs" fw={700} tt="uppercase" lts="0.06em" c="dimmed" mb={10}>
                  New label
                </Text>
                <Stack gap={10}>
                  <TextInput
                    label="Name"
                    placeholder="e.g. Electronics"
                    value={newLabelName}
                    onChange={(e) => setNewLabelName(e.currentTarget.value)}
                    size="sm"
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateLabel()}
                  />
                  <div>
                    <Text size="xs" fw={500} mb={6}>
                      Color
                    </Text>
                    <Group gap={6}>
                      {LABEL_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setNewLabelColor(color)}
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: color,
                            border:
                              newLabelColor === color
                                ? '2px solid var(--dt-bg)'
                                : '2px solid transparent',
                            outline: newLabelColor === color ? `2px solid ${color}` : 'none',
                            outlineOffset: 2,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        />
                      ))}
                    </Group>
                  </div>
                  <Group gap={8}>
                    <Button size="sm" onClick={handleCreateLabel} loading={createLabel.isPending}>
                      Create
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => {
                        setShowNewLabel(false);
                        setNewLabelName('');
                        setNewLabelColor(LABEL_COLORS[0]);
                      }}
                    >
                      Cancel
                    </Button>
                  </Group>
                </Stack>
              </Paper>
            )}
          </div>

          {/* Status */}
          <div>
            <Text component="label" size="sm" fw={500} mb={6} display="block">
              Status
            </Text>
            <SegmentedControl
              value={status}
              onChange={(v) => setStatus(v as typeof status)}
              data={[
                { value: 'owned', label: 'Owned' },
                { value: 'loaned', label: 'Loaned' },
                { value: 'missing', label: 'Missing' },
              ]}
            />
          </div>

          {/* Tier */}
          <div>
            <Text component="label" size="sm" fw={500} mb={6} display="block">
              Tier
            </Text>
            <SegmentedControl
              value={tier}
              onChange={(v) => setTier(v as typeof tier)}
              data={[
                { value: 'full', label: 'Full' },
                { value: 'quick', label: 'Quick' },
              ]}
            />
            <Text size="xs" c="dimmed" mt={4}>
              Quick items are hidden from dashboards and totals by default.
            </Text>
          </div>
        </Stack>
      </Paper>

      {/* ── CUSTOM FIELDS ───────────────────────────────────────── */}
      <Paper withBorder p={20} radius="md">
        <Text fw={700} size="xs" tt="uppercase" lts="0.06em" c="dimmed" mb={14}>
          Custom fields
        </Text>
        <Stack gap={14}>
          {customFields.map((field, index) => (
            <Group key={field.key} gap={8} align="flex-end">
              <TextInput
                label={field.unit ? `${field.label} (${field.unit})` : field.label}
                value={field.value ?? ''}
                onChange={(e) => {
                  const value = e.currentTarget.value;
                  setCustomFields((prev) =>
                    prev.map((f, i) => (i === index ? { ...f, value } : f))
                  );
                }}
                style={{ flex: 1 }}
              />
              <ActionIcon
                variant="default"
                size={36}
                onClick={() => setCustomFields((prev) => prev.filter((_, i) => i !== index))}
              >
                <IconX size={14} />
              </ActionIcon>
            </Group>
          ))}
          {!showNewField ? (
            <button type="button" style={linkBtnStyle} onClick={() => setShowNewField(true)}>
              <IconPlus size={12} />
              Add custom field
            </button>
          ) : (
            <Paper withBorder p={12} radius="sm" style={{ background: 'var(--dt-gray-0)' }}>
              <Group gap={8} align="flex-end">
                <TextInput
                  label="Field name"
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.currentTarget.value)}
                  style={{ flex: 1 }}
                  size="sm"
                />
                <TextInput
                  label="Value"
                  value={newFieldValue}
                  onChange={(e) => setNewFieldValue(e.currentTarget.value)}
                  style={{ flex: 1 }}
                  size="sm"
                />
                <Button size="sm" onClick={handleAddCustomField} mb={1}>
                  Add
                </Button>
                <ActionIcon
                  variant="default"
                  size={36}
                  mb={1}
                  onClick={() => {
                    setShowNewField(false);
                    setNewFieldLabel('');
                    setNewFieldValue('');
                  }}
                >
                  <IconX size={14} />
                </ActionIcon>
              </Group>
            </Paper>
          )}
        </Stack>
      </Paper>

      {/* ── PRODUCT DETAILS (collapsible) ──────────────────────── */}
      <Paper withBorder p={20} radius="md">
        <SectionHeader
          title="Product details"
          hint="Manufacturer, model, serial number, quantity"
          open={showDetails}
          onToggle={() => setShowDetails((p) => !p)}
        />
        <Collapse expanded={showDetails}>
          <Stack gap={14} mt={16}>
            <SimpleGrid cols={2} spacing={12}>
              <TextInput
                label="Manufacturer"
                placeholder="e.g. Sony"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.currentTarget.value)}
              />
              <TextInput
                label="Model"
                placeholder="e.g. WH-1000XM5"
                value={model}
                onChange={(e) => setModel(e.currentTarget.value)}
                classNames={{ input: 'mono' }}
              />
            </SimpleGrid>
            <SimpleGrid cols={2} spacing={12}>
              <TextInput
                label="Serial number"
                placeholder="e.g. SN-XXXXXXX"
                value={serial}
                onChange={(e) => setSerial(e.currentTarget.value)}
                classNames={{ input: 'mono' }}
              />
              <NumberInput label="Quantity" min={1} value={quantity} onChange={setQuantity} />
            </SimpleGrid>
          </Stack>
        </Collapse>
      </Paper>

      {/* ── PURCHASE & VALUE (collapsible) ─────────────────────── */}
      <Paper withBorder p={20} radius="md">
        <SectionHeader
          title="Purchase & value"
          hint="Price, purchase date, warranty, insurance"
          open={showPurchase}
          onToggle={() => setShowPurchase((p) => !p)}
        />
        <Collapse expanded={showPurchase}>
          <Stack gap={14} mt={16}>
            <SimpleGrid cols={2} spacing={12}>
              <NumberInput
                label="Purchase price"
                placeholder="0.00"
                decimalScale={2}
                fixedDecimalScale
                leftSection={
                  <Text size="sm" c="dimmed">
                    $
                  </Text>
                }
                value={purchasePrice}
                onChange={setPurchasePrice}
              />
              <TextInput
                label="Purchase date"
                type="date"
                value={purchasedAt}
                onChange={(e) => setPurchasedAt(e.currentTarget.value)}
              />
            </SimpleGrid>
            <SimpleGrid cols={2} spacing={12}>
              <TextInput
                label="Warranty"
                placeholder="e.g. 2 years · Expires Jan 2027"
                value={warranty}
                onChange={(e) => setWarranty(e.currentTarget.value)}
              />
              <TextInput
                label="Warranty expires"
                type="date"
                value={warrantyExpiresAt}
                onChange={(e) => setWarrantyExpiresAt(e.currentTarget.value)}
              />
            </SimpleGrid>
            <Switch
              label="Insured"
              description="This item is covered by an insurance policy"
              checked={insured}
              onChange={(e) => setInsured(e.currentTarget.checked)}
            />
          </Stack>
        </Collapse>
      </Paper>

      {/* ── NOTES (collapsible) ────────────────────────────────── */}
      <Paper withBorder p={20} radius="md">
        <SectionHeader
          title="Notes"
          hint="Additional notes or reminders"
          open={showNotes}
          onToggle={() => setShowNotes((p) => !p)}
        />
        <Collapse expanded={showNotes}>
          <Textarea
            placeholder="Any extra notes about this item…"
            value={notes}
            onChange={(e) => setNotes(e.currentTarget.value)}
            autosize
            minRows={3}
            mt={16}
          />
        </Collapse>
      </Paper>

      {/* Bottom actions */}
      <Group justify="flex-end" pb={32}>
        <Button variant="default" disabled={isSaving} onClick={() => navigate({ to: '/items' })}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} loading={isSaving}>
          Save item
        </Button>
      </Group>
    </Stack>
  );
}

function SectionHeader({
  title,
  hint,
  open,
  onToggle,
}: {
  title: string;
  hint: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        background: 'none',
        border: 0,
        padding: 0,
        cursor: 'pointer',
        textAlign: 'left',
      }}
    >
      {open ? (
        <IconChevronDown size={16} color="var(--dt-fg-2)" style={{ flexShrink: 0 }} />
      ) : (
        <IconChevronRight size={16} color="var(--dt-fg-2)" style={{ flexShrink: 0 }} />
      )}
      <div>
        <Text fw={600} size="sm">
          {title}
        </Text>
        {!open && (
          <Text size="xs" c="dimmed">
            {hint}
          </Text>
        )}
      </div>
    </button>
  );
}
