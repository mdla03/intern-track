import { useEffect, useState } from 'react';
import {
  MantineProvider, Table, Container, Title, Text, Group, ActionIcon, Loader, Paper, Stack, TextInput, Button, Tooltip, Modal, Badge} from '@mantine/core';
import {Clock, RefreshCw, Play, Square, Trash2, PlayCircle, Pause, Pencil} from 'lucide-react';
import api from './api';

function App() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [taskName, setTaskName] = useState('');
  const [now, setNow] = useState(new Date());
  const [editingLog, setEditingLog] = useState(null); // Stores the log object being edited
  const [newTitle, setNewTitle] = useState('');      // Stores the temp text
  const [deletingLog, setDeletingLog] = useState(null);


  const formatHHMMSS = (hours) => {
    if (hours < 0) hours = 0;
    const totalSeconds = Math.floor(hours * 3600);
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };


  // FETCH DATA FROM .NET
  const fetchLogs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/worklogs');
      setLogs(response.data);
    } catch (error) {
      console.error("Connection Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTask = async () => {
    if (!taskName) return; // Don't start a task without a name

    try {
      const newLog = {
        taskName: taskName,
        startTime: new Date().toISOString(), // Sends the current time in UTC
        endTime: null
      };

      await api.post('/worklogs', newLog);

      setTaskName(''); // Clear the input box
      await fetchLogs();     // Refresh the table to show the new task
    } catch (error) {
      console.error("Error starting task:", error);
    }
  };

  const handleStopTask = async (log) => {
    try {
      const updatedLog = {
        ...log,
        endTime: new Date().toISOString() // Set the end time to now
      };

      // We use the ID in the URL for PUT requests
      await api.put(`/worklogs/${log.id}`, updatedLog);

      await fetchLogs(); // Refresh the table
    } catch (error) {
      console.error("Error stopping task:", error);
    }
  };

  // const handleDeleteTask = async (id) => {
  //   // Always good practice to ask before deleting
  //   if (!window.confirm("Are you sure you want to delete this log?")) return;
  //
  //   try {
  //     await api.delete(`/worklogs/${id}`);
  //
  //     // Refresh the list immediately so the row disappears
  //     fetchLogs();
  //   } catch (error) {
  //     console.error("Error deleting task:", error);
  //   }
  // };

  const handleConfirmDelete = async () => {
    if (!deletingLog) return;

    try {
      await api.delete(`/worklogs/${deletingLog.id}`);
      setDeletingLog(null); // Close the modal
      await fetchLogs();         // Refresh list
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  const handlePauseTask = async (log) => {
    const sessionHours = (new Date() - new Date(log.startTime)) / 3600000;
    const updatedLog = {
      ...log,
      isPaused: true,
      accumulatedHours: log.accumulatedHours + sessionHours
    };
    await api.put(`/worklogs/${log.id}`, updatedLog);
    await fetchLogs();
  };

  const handleResumeTask = async (log) => {
    const updatedLog = {
      ...log,
      isPaused: false,
      startTime: new Date().toISOString() // Reset start time to "now"
    };
    await api.put(`/worklogs/${log.id}`, updatedLog);
    await fetchLogs();
  };

  const handleSaveEdit = async () => {
    try {
      const updatedLog = { ...editingLog, taskName: newTitle };
      await api.put(`/worklogs/${editingLog.id}`, updatedLog);
      setEditingLog(null); // Close modal
      await fetchLogs();        // Refresh data
    } catch (error) {
      console.error("Edit error:", error);
    }
  };

  const calculateGrandTotal = () => {
    const totalHours = logs.reduce((sum, log) => {
      if (log.endTime) {
        // 1. Task is finished
        return sum + log.totalHours;
      } else if (log.isPaused) {
        // 2. Task is paused (show only what was earned before the pause)
        return sum + log.accumulatedHours;
      } else {
        // 3. Task is active (calculate earned time + live ticking time)
        const liveSession = (now - new Date(log.startTime)) / 3600000;
        return sum + log.accumulatedHours + liveSession;
      }
    }, 0);

    return formatHHMMSS(totalHours);
  };


  useEffect(() => {
    fetchLogs();
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
      <MantineProvider>
        <Container size="md" py="xl">
          <Stack gap="xl">
            {/* HEADER SECTION */}
            <Paper p="md" radius="md" withBorder>
              <Group justify="space-between">
                <Group>
                  <Clock size={30} color="#228be6" />
                  <Title order={2}>InternTrack</Title>
                </Group>
                <ActionIcon variant="light" size="lg" onClick={fetchLogs} loading={loading}>
                  <RefreshCw size={20} />
                </ActionIcon>
              </Group>
            </Paper>

            {/* TOTAL HOURS SUMMARY CARD */}
            <Paper
                p="lg"
                radius="md"
                withBorder
                style={{
                  background: 'linear-gradient(135deg, #e7f5ff 0%, #ffffff 100%)',
                  borderLeft: '5px solid #228be6'
                }}
            >
              <Group justify="space-between">
                <Stack gap={0}>
                  <Text c="dimmed" size="sm" fw={700} tt="uppercase">Total Hours Worked</Text>
                  <Title order={1} c="blue.9" style={{ fontFamily: 'monospace', fontSize: '2.5rem' }}>
                    {calculateGrandTotal()}
                  </Title>
                </Stack>

                {/* Optional: Add a badge showing how many tasks are being counted */}
                <Badge size="xl" variant="dot" color="blue">
                  {logs.length} Tasks Recorded
                </Badge>
              </Group>
            </Paper>

            <Paper p="md" radius="md" withBorder shadow="xs">
              <Group align="flex-end">
                <TextInput
                    label="What are you working on?"
                    placeholder="Enter task name..."
                    style={{ flex: 1 }}
                    value={taskName}
                    onChange={(e) => setTaskName(e.currentTarget.value)}
                />
                <Button
                    leftSection={<Play size={16} />}
                    onClick={handleStartTask}
                    disabled={!taskName}
                >
                  Start Timer
                </Button>
              </Group>
            </Paper>



            {/* TABLE SECTION */}
            <Paper shadow="xs" p="md" withBorder radius="md">
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Task</Table.Th>
                    <Table.Th>Start</Table.Th>
                    <Table.Th>End</Table.Th>
                    <Table.Th>Duration</Table.Th>
                    <Table.Th style={{ width: '150px', textAlign: 'center' }}>Actions</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {loading ? (
                      <Table.Tr><Table.Td colSpan={5  } align="center"><Loader/></Table.Td></Table.Tr>
                  ) : (
                      logs.map((log) => (
                          <Table.Tr key={log.id}>
                            {/*<Table.Td fw={500}>{log.taskName}*/}
                            {/*  <Tooltip label="Edit Task Name">*/}
                            {/*    <ActionIcon*/}
                            {/*        variant="subtle"*/}
                            {/*        color="gray"*/}
                            {/*        size="xs"*/}
                            {/*        onClick={() => {*/}
                            {/*          setEditingLog(log);*/}
                            {/*          setNewTitle(log.taskName);*/}
                            {/*        }}*/}
                            {/*    >*/}
                            {/*      <Pencil size={10} color="gray" />*/}
                            {/*    </ActionIcon>*/}
                            {/*  </Tooltip>*/}
                            {/*</Table.Td>*/}
                            <Table.Td>
                              <Group gap="xs" wrap="nowrap">
                                {/* The Task Name */}
                                <Text fw={500} size="sm" truncate>
                                  {log.taskName}
                                </Text>

                                {/* The Edit Pencil */}
                                <Tooltip label="Rename Task" withArrow position="right" openDelay={500}>
                                  <ActionIcon
                                      variant="subtle"
                                      color="gray"
                                      size="sm" // Small but clickable
                                      onClick={() => {
                                        setEditingLog(log);
                                        setNewTitle(log.taskName);
                                      }}
                                      // Style: Makes it slightly transparent until you hover over it
                                      style={{ opacity: 0.6 }}
                                      className="edit-icon"
                                  >
                                    <Pencil size={14} />
                                  </ActionIcon>
                                </Tooltip>
                              </Group>
                            </Table.Td>
                            <Table.Td>{new Date(log.startTime).toLocaleString()}</Table.Td>
                            <Table.Td>
                              {log.endTime ? new Date(log.endTime).toLocaleString() : <Text c="green" fs="italic">Ongoing...</Text>}
                            </Table.Td>
                            {/*<Table.Td>
                              {log.endTime ? (
                                  // For finished tasks: Use the static duration from the backend
                                  formatHHMMSS(log.totalHours)
                              ) : (
                                  // For active tasks: Calculate (Now - StartTime) / 3600000 ms to get hours
                                  formatHHMMSS((now - new Date(log.startTime)) / 3600000)
                              )}
                            </Table.Td>*/}
                            <Table.Td style={{ fontFamily: 'monospace' }}>
                              {log.endTime ? (
                                  formatHHMMSS(log.totalHours)
                              ) : log.isPaused ? (
                                  formatHHMMSS(log.accumulatedHours) // Stay still if paused
                              ) : (
                                  // Only tick if NOT paused and NOT finished
                                  formatHHMMSS(log.accumulatedHours + (now - new Date(log.startTime)) / 3600000)
                              )}
                            </Table.Td>
                            <Table.Td>
                              <Group gap="xs" justify="center" wrap="nowrap">
                                {!log.endTime && (
                                    <>
                                    {log.isPaused ? (
                                        <Tooltip label="Resume">
                                          <ActionIcon variant="subtle" color="green" size="lg" onClick={() => handleResumeTask(log)}>
                                            <PlayCircle size={18} />
                                          </ActionIcon>
                                        </Tooltip>
                                    ) : (
                                        <Tooltip label="Pause">
                                          <ActionIcon variant="subtle" color="blue" size="lg" onClick={() => handlePauseTask(log)}>
                                            <Pause size={18} />
                                          </ActionIcon>
                                        </Tooltip>
                                    )}

                                    <Tooltip label="Stop Timer" withArrow position="bottom">
                                      <ActionIcon
                                          variant="subtle"
                                          color="yellow"
                                          size="lg"
                                          onClick={() => handleStopTask(log)}
                                      ><Square size={18}/>
                                      </ActionIcon>
                                    </Tooltip>
                                    </>
                                )}

                                <Tooltip label="Delete Log" withArrow position="bottom" color="gray">

                                  <ActionIcon
                                      variant="subtle"
                                      color="red"
                                      size="lg"
                                      onClick={() => setDeletingLog(log)}
                                  >
                                    <Trash2 size={18} />
                                  </ActionIcon>
                                </Tooltip>
                              </Group>
                            </Table.Td>
                          </Table.Tr>
                      ))
                  )}
                </Table.Tbody>
              </Table>
            </Paper>
          </Stack>
        </Container>

        <Modal
            opened={!!editingLog}
            onClose={() => setEditingLog(null)}
            title="Edit Task Name"
            centered
        >
          <Stack>
            <TextInput
                label="Task Name"
                value={newTitle}
                onChange={(e) => setNewTitle(e.currentTarget.value)}
            />
            <Button onClick={handleSaveEdit}>Save Changes</Button>
          </Stack>
        </Modal>

        <Modal
            opened={!!deletingLog}
            onClose={() => setDeletingLog(null)}
            title="Delete Work Log"
            centered
        >
          <Stack>
            <Text size="sm">
              Are you sure you want to delete the entry for <b>{deletingLog?.taskName}</b>?
              This action cannot be undone.
            </Text>

            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={() => setDeletingLog(null)}>
                Cancel
              </Button>
              <Button color="red" onClick={handleConfirmDelete}>
                Delete Log
              </Button>
            </Group>
          </Stack>
        </Modal>
      </MantineProvider>


  );
}

export default App;