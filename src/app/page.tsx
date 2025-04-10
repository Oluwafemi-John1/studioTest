
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";

import { suggestOptimalTimes } from '@/ai/flows/suggest-optimal-times';

// Define Task type
type Task = {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  time: string;
  completed: boolean;
};

// ItemTypes for react-dnd
const ItemTypes = {
  TASK: 'task',
};

// Function to generate a unique ID
const generateId = () => {
  return Math.random().toString(36).substring(2, 15);
};

// Task component that can be dragged
const TaskCard = ({ task, index, moveTask, toggleComplete, deleteTask, onUpdateTask }: {
  task: Task;
  index: number;
  moveTask: (dragIndex: number, hoverIndex: number) => void;
  toggleComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
}) => {
  const [{ isDragging }, drag] = useDrag({
    type: ItemTypes.TASK,
    item: { id: task.id, index },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const [{ isOver }, drop] = useDrop({
    accept: ItemTypes.TASK,
    hover: (item: any) => {
      if (!drag || !drop) {
        return;
      }

      const dragIndex = item.index;
      const hoverIndex = index;

      if (dragIndex === hoverIndex) {
        return;
      }

      moveTask(dragIndex, hoverIndex);
      item.index = hoverIndex;
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  const opacity = isDragging ? 0.4 : 1;

  const onTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onUpdateTask(task.id, { title: e.target.value });
  };

  const onDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onUpdateTask(task.id, { description: e.target.value });
  };

  const onPriorityChange = (value: "high" | "medium" | "low") => {
      onUpdateTask(task.id, { priority: value });
  };

    const onTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onUpdateTask(task.id, { time: e.target.value });
    };

  drag(drop(React.useRef(null)));

  return (
    <Card ref={drag} style={{ opacity, marginBottom: '0.5rem', backgroundColor: isOver ? '#EEEEEE' : 'white' }}>
      <CardHeader>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <CardTitle>
            <Input
              type="text"
              placeholder="Task title"
              value={task.title}
              onChange={onTitleChange}
            />
          </CardTitle>
          <Button variant="destructive" size="sm" onClick={() => deleteTask(task.id)}>Delete</Button>
        </div>
      </CardHeader>
      <CardContent>
        <Label>Description</Label>
        <Textarea
          placeholder="Task description"
          value={task.description}
          onChange={onDescriptionChange}
        />
        <div style={{ marginTop: '0.5rem' }}>
          <Label>Priority</Label>
          <Select value={task.priority} onValueChange={onPriorityChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div style={{ marginTop: '0.5rem' }}>
          <Label>Time</Label>
          <Input
            type="time"
            value={task.time}
            onChange={onTimeChange}
          />
        </div>
        <div style={{ marginTop: '0.5rem' }}>
          <Button onClick={() => toggleComplete(task.id)}>{task.completed ? 'Mark Incomplete' : 'Mark Complete'}</Button>
        </div>
      </CardContent>
    </Card>
  );
};

const DailySchedule = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
    const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Load tasks from local storage on initial load
    const storedTasks = localStorage.getItem('tasks');
    if (storedTasks) {
      setTasks(JSON.parse(storedTasks));
    }
  }, []);

    useEffect(() => {
        // Calculate and update progress whenever tasks change
        const completedTasks = tasks.filter(task => task.completed).length;
        const newProgress = tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0;
        setProgress(newProgress);
    }, [tasks]);

  useEffect(() => {
    // Save tasks to local storage whenever tasks change
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);

  const moveTask = useCallback(
    (dragIndex: number, hoverIndex: number) => {
      setTasks((prevTasks) => {
        const newTasks = [...prevTasks];
        const [draggedTask] = newTasks.splice(dragIndex, 1);
        newTasks.splice(hoverIndex, 0, draggedTask);
        return newTasks;
      });
    },
    []
  );

  const addTask = async () => {
    if (newTaskTitle.trim() !== '') {
      const newTask: Task = {
        id: generateId(),
        title: newTaskTitle.trim(),
        description: '',
        priority: 'medium',
        time: '09:00',
        completed: false,
      };

      // AI Time Suggestion
      try {
        const aiSuggestion = await suggestOptimalTimes({
          task: newTask.title,
          priority: newTask.priority,
          historicalData: '', // In a real app, fetch and include user's historical data here
        });

        newTask.time = aiSuggestion?.suggestedTime || '09:00';
      } catch (error) {
        console.error("Error getting AI time suggestion:", error);
      }

      setTasks([...tasks, newTask]);
      setNewTaskTitle('');
    }
  };

  const toggleComplete = (id: string) => {
    setTasks(
      tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((task) => task.id !== id));
  };

  const onUpdateTask = (id: string, updates: Partial<Task>) => {
    setTasks(
      tasks.map((task) =>
        task.id === id ? { ...task, ...updates } : task
      )
    );
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Card style={{ width: '100%', maxWidth: '600px' }}>
          <CardHeader>
            <CardTitle>DayWise - Plan Your Day</CardTitle>
          </CardHeader>
          <CardContent>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Input
                  type="text"
                  placeholder="Add new task"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                />
                <Button onClick={addTask}>Add Task</Button>
              </div>
            </div>
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                moveTask={moveTask}
                toggleComplete={toggleComplete}
                deleteTask={deleteTask}
                onUpdateTask={onUpdateTask}
              />
            ))}
             <div style={{ marginTop: '1rem' }}>
                            <h3>Daily Progress</h3>
                            <Progress value={progress} />
                            <p>{progress.toFixed(1)}%</p>
                        </div>
          </CardContent>
        </Card>
      </div>
    </DndProvider>
  );
};

export default DailySchedule;
