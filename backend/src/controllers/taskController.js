const { Op } = require('sequelize');
const { Task, User, Project, ProjectMember } = require('../models');

const isMember = async (projectId, userId) => {
  return await ProjectMember.findOne({ where: { projectId, userId } });
};

const createTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, assigneeId } = req.body;
    const { projectId } = req.params;

    if (!title) return res.status(400).json({ message: 'Title is required' });

    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.user.role !== 'admin') {
      const member = await isMember(projectId, req.user.id);
      if (!member) return res.status(403).json({ message: 'Access denied' });
    }

    const task = await Task.create({
      title, description, status, priority, dueDate, assigneeId,
      projectId, createdById: req.user.id,
    });

    const full = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] },
      ],
    });

    res.status(201).json(full);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const getTasks = async (req, res) => {
  try {
    const { projectId } = req.params;
    const project = await Project.findByPk(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.user.role !== 'admin') {
      const member = await isMember(projectId, req.user.id);
      if (!member) return res.status(403).json({ message: 'Access denied' });
    }

    const tasks = await Task.findAll({
      where: { projectId },
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const updateTask = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (req.user.role !== 'admin') {
      const member = await isMember(task.projectId, req.user.id);
      if (!member) return res.status(403).json({ message: 'Access denied' });
      // Members can only update status of their assigned tasks
      if (member.role !== 'admin' && task.createdById !== req.user.id && task.assigneeId !== req.user.id) {
        const { status } = req.body;
        if (Object.keys(req.body).some(k => k !== 'status')) {
          return res.status(403).json({ message: 'Members can only update task status' });
        }
        await task.update({ status });
        const updated = await Task.findByPk(task.id, {
          include: [
            { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
            { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] },
          ],
        });
        return res.json(updated);
      }
    }

    const { title, description, status, priority, dueDate, assigneeId } = req.body;
    await task.update({ title, description, status, priority, dueDate, assigneeId });

    const updated = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] },
      ],
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const deleteTask = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (req.user.role !== 'admin') {
      const member = await isMember(task.projectId, req.user.id);
      if (!member || (member.role !== 'admin' && task.createdById !== req.user.id)) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    await task.destroy();
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const getDashboard = async (req, res) => {
  try {
    const now = new Date();
    let taskWhere = {};

    if (req.user.role !== 'admin') {
      // Get projects user is member of
      const memberships = await ProjectMember.findAll({ where: { userId: req.user.id } });
      const projectIds = memberships.map(m => m.projectId);
      taskWhere.projectId = { [Op.in]: projectIds };
    }

    const [total, todo, inProgress, done, overdue] = await Promise.all([
      Task.count({ where: taskWhere }),
      Task.count({ where: { ...taskWhere, status: 'todo' } }),
      Task.count({ where: { ...taskWhere, status: 'in_progress' } }),
      Task.count({ where: { ...taskWhere, status: 'done' } }),
      Task.count({ where: { ...taskWhere, dueDate: { [Op.lt]: now }, status: { [Op.ne]: 'done' } } }),
    ]);

    const recentTasks = await Task.findAll({
      where: taskWhere,
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: Project, attributes: ['id', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
      limit: 5,
    });

    const overdueTasks = await Task.findAll({
      where: { ...taskWhere, dueDate: { [Op.lt]: now }, status: { [Op.ne]: 'done' } },
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: Project, attributes: ['id', 'name'] },
      ],
      order: [['dueDate', 'ASC']],
      limit: 5,
    });

    res.json({ stats: { total, todo, inProgress, done, overdue }, recentTasks, overdueTasks });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { createTask, getTasks, updateTask, deleteTask, getDashboard };
