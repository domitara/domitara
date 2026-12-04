import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Badge,
  Button,
  Group,
  Loader,
  Modal,
  Paper,
  PasswordInput,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { api } from '../api/client';

const providers = { discord: 'Discord', ntfy: 'ntfy', gotify: 'Gotify' } as const;
type Provider = keyof typeof providers;

interface Destination {
  id: string;
  name: string;
  provider: Provider;
  endpoint: string;
  topic: string;
  has_token: boolean;
  enabled: boolean;
}

const path = '/admin/notification-destinations';
const queryKey = ['admin', 'notification-destinations'] as const;

export function NotificationDestinationsTab() {
  const destinations = useQuery({
    queryKey,
    queryFn: () => api.get<Destination[]>(path),
  });
  const test = useMutation({
    mutationFn: (destination: Destination) => api.post<void>(`${path}/${destination.id}/test`, {}),
  });
  const [editing, setEditing] = useState<Destination | 'new' | null>(null);

  return (
    <Paper withBorder p={24} radius="md">
      <Stack gap="md">
        <Group justify="space-between" align="flex-start">
          <div>
            <Title order={2} size="h3">
              Notification destinations
            </Title>
            <Text c="dimmed" size="sm" mt={4}>
              Send due-soon and overdue maintenance reminders and warranty alerts for all homes. New
              destinations also receive current reminders.
            </Text>
          </div>
          <Button onClick={() => setEditing('new')}>Add destination</Button>
        </Group>
        {destinations.isPending && <Loader size="sm" />}
        {destinations.error && <Alert color="red">{destinations.error.message}</Alert>}
        {destinations.data?.length === 0 && (
          <Text c="dimmed" size="sm">
            No notification destinations configured.
          </Text>
        )}
        {test.isSuccess && (
          <Alert color="green">Test notification sent to {test.variables.name}.</Alert>
        )}
        {test.isError && (
          <Alert color="red">
            Test notification to {test.variables?.name} failed. {test.error.message}
          </Alert>
        )}
        {destinations.data?.map((destination) => (
          <Paper withBorder p="md" key={destination.id}>
            <Group justify="space-between">
              <div>
                <Group gap="xs">
                  <Text fw={600}>{destination.name}</Text>
                  <Badge color={destination.enabled ? 'green' : 'gray'} variant="light">
                    {destination.enabled ? 'Enabled' : 'Paused'}
                  </Badge>
                </Group>
                <Text c="dimmed" size="sm">
                  {providers[destination.provider]}
                  {destination.topic && ` · ${destination.topic}`}
                </Text>
              </div>
              <Group gap="xs">
                <Button
                  variant="light"
                  size="xs"
                  disabled={test.isPending}
                  loading={test.isPending && test.variables.id === destination.id}
                  onClick={() => test.mutate(destination)}
                >
                  Send test
                </Button>
                <Button variant="default" size="xs" onClick={() => setEditing(destination)}>
                  Edit
                </Button>
              </Group>
            </Group>
          </Paper>
        ))}
      </Stack>
      {editing !== null && (
        <DestinationModal
          destination={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </Paper>
  );
}

function DestinationModal({
  destination,
  onClose,
}: {
  destination?: Destination;
  onClose: () => void;
}) {
  const [provider, setProvider] = useState<Provider>(destination?.provider ?? 'discord');
  const [name, setName] = useState(destination?.name ?? '');
  const [endpoint, setEndpoint] = useState(destination?.endpoint ?? '');
  const [topic, setTopic] = useState(destination?.topic ?? '');
  const [token, setToken] = useState('');
  const [clearToken, setClearToken] = useState(false);
  const [enabled, setEnabled] = useState(destination?.enabled ?? true);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const queryClient = useQueryClient();
  const saved = async () => {
    await queryClient.invalidateQueries({ queryKey });
    onClose();
  };
  const save = useMutation({
    mutationFn: async () => {
      const settings = {
        name,
        enabled,
        endpoint: endpoint.trim() || undefined,
        topic: provider === 'ntfy' ? topic : undefined,
        token: provider === 'discord' ? undefined : clearToken ? '' : token.trim() || undefined,
      };
      if (destination) {
        await api.put<void>(`${path}/${destination.id}`, settings);
      } else {
        await api.post<{ id: string }>(path, { ...settings, provider });
      }
    },
    onSuccess: saved,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`${path}/${id}`),
    onSuccess: saved,
  });
  const busy = save.isPending || remove.isPending;
  const error = save.error ?? remove.error;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <Modal
      opened
      onClose={onClose}
      title={destination ? 'Edit notification destination' : 'Add notification destination'}
      closeOnClickOutside={!busy}
      closeOnEscape={!busy}
      withCloseButton={!busy}
    >
      <form onSubmit={submit}>
        <Stack gap="sm">
          {confirmRemove && destination ? (
            <>
              <Text size="sm">Remove {destination.name} and its delivery history?</Text>
              {remove.error && <Alert color="red">{remove.error.message}</Alert>}
              <Group justify="flex-end">
                <Button variant="default" disabled={busy} onClick={() => setConfirmRemove(false)}>
                  Cancel
                </Button>
                <Button color="red" loading={busy} onClick={() => remove.mutate(destination.id)}>
                  Remove destination
                </Button>
              </Group>
            </>
          ) : (
            <>
              <Select
                label="Service"
                data={Object.entries(providers).map(([value, label]) => ({ value, label }))}
                value={provider}
                onChange={(value) => {
                  if (value) {
                    setProvider(value as Provider);
                    setEndpoint('');
                    setToken('');
                  }
                }}
                allowDeselect={false}
                disabled={!!destination || busy}
              />
              <TextInput
                label="Destination name"
                value={name}
                onChange={(event) => setName(event.currentTarget.value)}
                required
                maxLength={100}
              />
              {provider === 'discord' ? (
                <PasswordInput
                  label="Discord webhook URL"
                  description={destination ? 'Leave blank to keep the saved webhook.' : undefined}
                  value={endpoint}
                  onChange={(event) => setEndpoint(event.currentTarget.value)}
                  required={!destination}
                  autoComplete="off"
                />
              ) : (
                <>
                  <TextInput
                    label="Server URL"
                    type="url"
                    placeholder={
                      provider === 'ntfy' ? 'https://ntfy.sh' : 'https://gotify.example.com'
                    }
                    value={endpoint}
                    onChange={(event) => setEndpoint(event.currentTarget.value)}
                    required
                  />
                  {provider === 'ntfy' && (
                    <TextInput
                      label="Topic"
                      description="Use an access-controlled topic for private reminders."
                      value={topic}
                      onChange={(event) => setTopic(event.currentTarget.value)}
                      maxLength={64}
                      required
                    />
                  )}
                  <PasswordInput
                    label={provider === 'gotify' ? 'Application token' : 'Access token'}
                    description={
                      destination?.has_token
                        ? 'Leave blank to keep the saved token.'
                        : provider === 'ntfy'
                          ? 'Optional for topics that allow anonymous publishing.'
                          : undefined
                    }
                    value={token}
                    onChange={(event) => setToken(event.currentTarget.value)}
                    required={provider === 'gotify' && !destination?.has_token}
                    disabled={clearToken}
                    autoComplete="new-password"
                  />
                  {provider === 'ntfy' && destination?.has_token && (
                    <Switch
                      label="Remove saved access token"
                      checked={clearToken}
                      onChange={(event) => setClearToken(event.currentTarget.checked)}
                    />
                  )}
                </>
              )}
              <Switch
                label="Send reminders automatically"
                description="You can send a test message while automatic delivery is paused."
                checked={enabled}
                onChange={(event) => setEnabled(event.currentTarget.checked)}
              />
              {error && <Alert color="red">{error.message}</Alert>}
              <Group justify="space-between" mt="xs">
                {destination && (
                  <Button
                    color="red"
                    variant="subtle"
                    disabled={busy}
                    onClick={() => setConfirmRemove(true)}
                  >
                    Remove
                  </Button>
                )}
                <Group justify="flex-end" ml="auto">
                  <Button variant="default" disabled={busy} onClick={onClose}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={busy}>
                    Save destination
                  </Button>
                </Group>
              </Group>
            </>
          )}
        </Stack>
      </form>
    </Modal>
  );
}
