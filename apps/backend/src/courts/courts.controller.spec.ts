import { Test, TestingModule } from '@nestjs/testing';
import { CourtsController } from './courts.controller.js';
import { CourtsService } from './courts.service.js';

describe('CourtsController', () => {
  let controller: CourtsController;

  beforeEach(async () => {
    Reflect.defineMetadata(
      'design:paramtypes',
      [CourtsService],
      CourtsController,
    );
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CourtsController],
      providers: [{ provide: CourtsService, useValue: {} }],
    }).compile();

    controller = module.get<CourtsController>(CourtsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
