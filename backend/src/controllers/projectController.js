const { Op } = require('sequelize');
const { Project, ProjectMember, User, Task } = require('../models');

const createProject = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Project name is required' });

    const project = await Project.create({ name, description, ownerId: req.user.id });
    // Owner is always a project admin member
    await ProjectMember.create({ projectId: project.id, userId: req.user.id, role: 'admin' });

    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const getProjects = async (req, res) => {
  try {
    let projects;
    if (req.user.role === 'admin') {
      // Global admins see all projects
      projects = await Project.findAll({
        include: [
          { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
          { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: ['role'] } },
        ],
        order: [['createdAt', 'DESC']],
      });
    } else {
      // Members see only their projects
      const memberships = await ProjectMember.findAll({ where: { userId: req.user.id } });
      const projectIds = memberships.map(m => m.projectId);
      projects = await Project.findAll({
        where: { id: { [Op.in]: projectIds } },
        include: [
          { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
          { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: ['role'] } },
        ],
        order: [['createdAt', 'DESC']],
      });
    }
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const getProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'members', attributes: ['id', 'name', 'email'], through: { attributes: ['role'] } },
        {
          model: Task,
          include: [
            { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
            { model: User, as: 'createdBy', attributes: ['id', 'name', 'email'] },
          ]
        },
      ],
    });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Access check
    if (req.user.role !== 'admin') {
      const member = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id } });
      if (!member) return res.status(403).json({ message: 'Access denied' });
    }

    res.json(project);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const updateProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    // Only global admin or project owner can update
    if (req.user.role !== 'admin' && project.ownerId !== req.user.id) {
      const member = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id, role: 'admin' } });
      if (!member) return res.status(403).json({ message: 'Access denied' });
    }

    const { name, description, status } = req.body;
    await project.update({ name, description, status });
    res.json(project);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const deleteProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.user.role !== 'admin' && project.ownerId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Task.destroy({ where: { projectId: project.id } });
    await ProjectMember.destroy({ where: { projectId: project.id } });
    await project.destroy();
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const addMember = async (req, res) => {
  try {
    const { userId, role } = req.body;
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.user.role !== 'admin' && project.ownerId !== req.user.id) {
      const member = await ProjectMember.findOne({ where: { projectId: project.id, userId: req.user.id, role: 'admin' } });
      if (!member) return res.status(403).json({ message: 'Access denied' });
    }

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const existing = await ProjectMember.findOne({ where: { projectId: project.id, userId } });
    if (existing) return res.status(409).json({ message: 'User already a member' });

    const pm = await ProjectMember.create({ projectId: project.id, userId, role: role || 'member' });
    res.status(201).json(pm);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const removeMember = async (req, res) => {
  try {
    const { memberId } = req.params;
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.user.role !== 'admin' && project.ownerId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await ProjectMember.destroy({ where: { projectId: project.id, userId: memberId } });
    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { createProject, getProjects, getProject, updateProject, deleteProject, addMember, removeMember };
