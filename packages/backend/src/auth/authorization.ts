import { FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Authorization middleware to verify device ownership
 * Ensures the authenticated user owns the requested device
 */
export async function authorizeDeviceOwnership(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    // Check if user is authenticated
    if (!request.user || !request.user.userId) {
      return reply.code(401).send({
        error: 'Unauthorized',
        message: 'Authentication required',
      });
    }

    // Get device ID from params
    const { id } = request.params as { id: string };

    if (!id) {
      return reply.code(400).send({
        error: 'Bad Request',
        message: 'Device ID required',
      });
    }

    // Check if device exists and belongs to user
    const device = await prisma.device.findUnique({
      where: { id },
      select: { userId: true },
    });

    if (!device) {
      return reply.code(404).send({
        error: 'Not Found',
        message: 'Device not found',
      });
    }

    if (device.userId !== request.user.userId) {
      return reply.code(403).send({
        error: 'Forbidden',
        message: 'Insufficient permissions to access this device',
      });
    }

    // User owns the device, continue
  } catch (error) {
    throw error;
  }
}

/**
 * Authorization middleware to verify session ownership
 * Ensures the authenticated user owns the device that owns the session
 */
export async function authorizeSessionOwnership(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    // Check if user is authenticated
    if (!request.user || !request.user.userId) {
      return reply.code(401).send({
        error: 'Unauthorized',
        message: 'Authentication required',
      });
    }

    // Get session ID from params
    const { id } = request.params as { id: string };

    if (!id) {
      return reply.code(400).send({
        error: 'Bad Request',
        message: 'Session ID required',
      });
    }

    // Check if session exists and get associated device
    const session = await prisma.session.findUnique({
      where: { id },
      select: {
        device: {
          select: { userId: true },
        },
      },
    });

    if (!session) {
      return reply.code(404).send({
        error: 'Not Found',
        message: 'Session not found',
      });
    }

    if (session.device.userId !== request.user.userId) {
      return reply.code(403).send({
        error: 'Forbidden',
        message: 'Insufficient permissions to access this session',
      });
    }

    // User owns the session, continue
  } catch (error) {
    throw error;
  }
}

/**
 * Authorization middleware to filter devices by user
 * For list endpoints, ensures only user's devices are returned
 */
export async function authorizeDeviceList(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    // Check if user is authenticated
    if (!request.user || !request.user.userId) {
      return reply.code(401).send({
        error: 'Unauthorized',
        message: 'Authentication required',
      });
    }

    // User is authenticated, continue
    // The route handler should filter devices by userId
  } catch (error) {
    throw error;
  }
}

/**
 * Authorization middleware to filter sessions by user
 * For list endpoints, ensures only user's sessions are returned
 */
export async function authorizeSessionList(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    // Check if user is authenticated
    if (!request.user || !request.user.userId) {
      return reply.code(401).send({
        error: 'Unauthorized',
        message: 'Authentication required',
      });
    }

    // User is authenticated, continue
    // The route handler should filter sessions by userId
  } catch (error) {
    throw error;
  }
}
