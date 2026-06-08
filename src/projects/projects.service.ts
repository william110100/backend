import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Project, ProjectDocument } from './schemas/project.schema';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

export const DEFAULT_PROJECT_NAME = 'Default Project';
export const DEFAULT_SYSTEM_PROMPT = 'You are a helpful, concise assistant.';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
  ) {}

  create(userId: string, dto: CreateProjectDto): Promise<ProjectDocument> {
    return this.projectModel.create({
      user_id: userId,
      name: dto.name,
      system_prompt: dto.systemPrompt ?? '',
    });
  }

  findAll(userId: string): Promise<ProjectDocument[]> {
    return this.projectModel
      .find({ user_id: userId })
      .sort({ created_at: -1 })
      .exec();
  }

  async findOne(userId: string, id: string): Promise<ProjectDocument> {
    const project = await this.projectModel
      .findOne({ _id: id, user_id: userId })
      .exec();
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateProjectDto,
  ): Promise<ProjectDocument> {
    const update: Record<string, unknown> = {};
    if (dto.name !== undefined) update.name = dto.name;
    if (dto.systemPrompt !== undefined) update.system_prompt = dto.systemPrompt;

    const project = await this.projectModel
      .findOneAndUpdate({ _id: id, user_id: userId }, update, { new: true })
      .exec();
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.projectModel
      .findOneAndDelete({ _id: id, user_id: userId })
      .exec();
    if (!result) throw new NotFoundException('Project not found');
  }

  async ensureDefaultProject(userId: string): Promise<ProjectDocument> {
    const existing = await this.projectModel
      .findOne({ user_id: userId })
      .sort({ created_at: 1 })
      .exec();
    if (existing) return existing;

    return this.projectModel.create({
      user_id: userId,
      name: DEFAULT_PROJECT_NAME,
      system_prompt: DEFAULT_SYSTEM_PROMPT,
    });
  }
}
