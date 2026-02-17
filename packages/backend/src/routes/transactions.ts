import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

// Schema for transaction test
const TransactionTestSchema = z.object({
  shouldFail: z.boolean().optional().default(false),
  authToken: z.string().min(1),
  deviceHostname: z.string().min(1),
  sessionTitle: z.string().min(1),
});

type TransactionTestBody = z.infer<typeof TransactionTestSchema>;

export default async function transactionRoutes(fastify: FastifyInstance) {
  // POST /api/transactions/test-rollback
  // Test database transaction rollback on error
  fastify.post(
    '/api/transactions/test-rollback',
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { authToken, deviceHostname } = request.body as {
          authToken: string;
          deviceHostname: string;
        };

        if (!authToken || !deviceHostname) {
          return reply.status(400).send({
            success: false,
            error: 'authToken and deviceHostname are required',
          });
        }

        // Use a transaction that will fail
        try {
          await prisma.$transaction(async (tx) => {
            // Step 1: Find or create user
            let user = await tx.user.findUnique({ where: { authToken } });
            if (!user) {
              user = await tx.user.create({ data: { authToken } });
            }

            // Step 2: Create device
            const device = await tx.device.create({
              data: {
                userId: user.id,
                hostname: deviceHostname,
                platform: 'macos',
                type: 'desktop',
                status: 'online',
                lastSeenAt: new Date(),
              },
            });

            fastify.log.info({ deviceId: device.id }, 'Device created in transaction');

            // Step 3: Intentionally throw an error to trigger rollback
            throw new Error('Intentional error to test rollback');
          });
        } catch (txError: any) {
          // Transaction should have rolled back
          fastify.log.info('Transaction rolled back as expected');

          // Step 4: Verify device was not persisted
          const deviceCount = await prisma.device.count({
            where: { hostname: deviceHostname },
          });

          // Step 5: Return success if rollback worked
          if (deviceCount === 0) {
            return reply.status(200).send({
              success: true,
              message: 'Transaction rolled back successfully',
              rollbackConfirmed: true,
              devicePersisted: false,
              error: txError.message,
            });
          } else {
            return reply.status(500).send({
              success: false,
              message: 'Transaction rollback failed - device was persisted',
              rollbackConfirmed: false,
              devicePersisted: true,
            });
          }
        }

        // This shouldn't be reached
        return reply.status(500).send({
          success: false,
          message: 'Transaction should have failed',
        });
      } catch (error: any) {
        fastify.log.error({ error }, 'Error in rollback test');
        return reply.status(500).send({
          success: false,
          error: 'Internal server error',
          message: error.message,
        });
      }
    }
  );

  // POST /api/transactions/test-commit
  // Test database transaction commit on success
  fastify.post(
    '/api/transactions/test-commit',
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const validatedData = TransactionTestSchema.parse(request.body) as TransactionTestBody;
        const { authToken, deviceHostname, sessionTitle } = validatedData;

        // Use a transaction that will succeed
        const result = await prisma.$transaction(async (tx) => {
          // Step 1: Find or create user
          let user = await tx.user.findUnique({ where: { authToken } });
          if (!user) {
            user = await tx.user.create({ data: { authToken } });
          }

          fastify.log.info({ userId: user.id }, 'User found/created in transaction');

          // Step 2: Create device
          const device = await tx.device.create({
            data: {
              userId: user.id,
              hostname: deviceHostname,
              platform: 'linux',
              type: 'server',
              status: 'online',
              lastSeenAt: new Date(),
            },
          });

          fastify.log.info({ deviceId: device.id }, 'Device created in transaction');

          // Step 3: Create session for device
          const session = await tx.session.create({
            data: {
              deviceId: device.id,
              title: sessionTitle,
              workingDirectory: '/tmp/test',
              status: 'active',
            },
          });

          fastify.log.info({ sessionId: session.id }, 'Session created in transaction');

          return { device, session };
        });

        // Step 4: Transaction committed successfully
        fastify.log.info('Transaction committed successfully');

        // Step 5: Verify both device and session were persisted
        const deviceExists = await prisma.device.findUnique({
          where: { id: result.device.id },
        });

        const sessionExists = await prisma.session.findUnique({
          where: { id: result.session.id },
        });

        if (deviceExists && sessionExists) {
          return reply.status(200).send({
            success: true,
            message: 'Transaction committed successfully',
            commitConfirmed: true,
            device: result.device,
            session: result.session,
            devicePersisted: true,
            sessionPersisted: true,
          });
        } else {
          return reply.status(500).send({
            success: false,
            message: 'Transaction commit verification failed',
            commitConfirmed: false,
            devicePersisted: !!deviceExists,
            sessionPersisted: !!sessionExists,
          });
        }
      } catch (error: any) {
        fastify.log.error({ error }, 'Error in commit test');

        // Handle validation errors
        if (error instanceof z.ZodError) {
          const firstError = error.errors[0];
          return reply.status(400).send({
            success: false,
            error: 'Validation error',
            message: firstError.message,
            details: error.errors,
          });
        }

        return reply.status(500).send({
          success: false,
          error: 'Internal server error',
          message: error.message,
        });
      }
    }
  );
}
