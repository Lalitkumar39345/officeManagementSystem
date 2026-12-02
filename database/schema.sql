-- =====================================================
-- Office Management System (OMS) Database Schema
-- Database: MySQL 8.0+ / MariaDB (XAMPP compatible)
-- =====================================================

CREATE DATABASE IF NOT EXISTS `oms_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `oms_db`;

-- Drop existing tables if needed (in reverse order of foreign keys)
DROP TABLE IF EXISTS `tasks`;
DROP TABLE IF EXISTS `leaves`;
DROP TABLE IF EXISTS `attendance`;
DROP TABLE IF EXISTS `users`;

-- 1. USERS TABLE
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'manager', 'employee') NOT NULL DEFAULT 'employee',
  `department` VARCHAR(100) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. ATTENDANCE TABLE
CREATE TABLE `attendance` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `date` DATE NOT NULL,
  `punch_in` TIME DEFAULT NULL,
  `punch_out` TIME DEFAULT NULL,
  `status` ENUM('present', 'absent', 'half-day', 'late') NOT NULL DEFAULT 'present',
  UNIQUE KEY `user_date_unique` (`user_id`, `date`),
  CONSTRAINT `fk_attendance_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. LEAVES TABLE
CREATE TABLE `leaves` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `reason` TEXT NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_leaves_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. TASKS TABLE
CREATE TABLE `tasks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `assigned_to` INT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `status` ENUM('pending', 'in-progress', 'completed') NOT NULL DEFAULT 'pending',
  `due_date` DATE NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tasks_user` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- INDEXES FOR QUERY OPTIMIZATION
CREATE INDEX `idx_attendance_date` ON `attendance` (`date`);
CREATE INDEX `idx_leaves_status` ON `leaves` (`status`);
CREATE INDEX `idx_tasks_status` ON `tasks` (`status`);
CREATE INDEX `idx_tasks_assigned_to` ON `tasks` (`assigned_to`);

-- 5. MESSAGES TABLE (Real-Time Internal Chat)
CREATE TABLE IF NOT EXISTS `messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `sender_id` INT NOT NULL,
  `receiver_id` INT NOT NULL,
  `message` TEXT NOT NULL,
  `is_read` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_messages_receiver` FOREIGN KEY (`receiver_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  INDEX `idx_messages_pair` (`sender_id`, `receiver_id`),
  INDEX `idx_messages_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. NOTIFICATIONS TABLE (System & Activity Alerts)
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('task', 'leave', 'attendance', 'message', 'system') DEFAULT 'system',
  `link` VARCHAR(255) DEFAULT NULL,
  `is_read` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  INDEX `idx_notifications_user` (`user_id`, `is_read`),
  INDEX `idx_notifications_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. CLIENTS TABLE (Confidential - Restricted to Super Admin Only)
CREATE TABLE IF NOT EXISTS `clients` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `company` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `contract_value` DECIMAL(12, 2) DEFAULT 0.00,
  `status` ENUM('active', 'inactive', 'lead') DEFAULT 'active',
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_clients_company` (`company`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. PROJECTS TABLE (Project Name & Domain visible to Managers, Client details hidden)
CREATE TABLE IF NOT EXISTS `projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` INT NOT NULL,
  `manager_id` INT DEFAULT NULL,
  `name` VARCHAR(200) NOT NULL,
  `domain` VARCHAR(150) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `status` ENUM('planning', 'in-progress', 'review', 'completed', 'on-hold') DEFAULT 'planning',
  `start_date` DATE DEFAULT NULL,
  `deadline` DATE DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_projects_client` FOREIGN KEY (`client_id`) REFERENCES `clients` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_projects_manager` FOREIGN KEY (`manager_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  INDEX `idx_projects_domain` (`domain`),
  INDEX `idx_projects_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. PROJECT ASSIGNMENTS TABLE (Manager delegates project domain to Employees)
CREATE TABLE IF NOT EXISTS `project_assignments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `project_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `assigned_by` INT NOT NULL,
  `role_in_project` VARCHAR(100) DEFAULT 'Developer / Contributor',
  `notes` TEXT DEFAULT NULL,
  `assigned_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_project_assign_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_project_assign_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_project_assign_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  UNIQUE KEY `unique_project_assignment` (`project_id`, `user_id`),
  INDEX `idx_proj_assign_user` (`user_id`),
  INDEX `idx_proj_assign_project` (`project_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. ANNOUNCEMENTS / BROADCASTS TABLE (Admin sends broadcasts to all employees, managers, or everyone)
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `sender_id` INT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `target_role` ENUM('all', 'employee', 'manager') DEFAULT 'all',
  `priority` ENUM('normal', 'important', 'urgent') DEFAULT 'normal',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_announcements_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  INDEX `idx_announcements_target` (`target_role`),
  INDEX `idx_announcements_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. ANNOUNCEMENT DISMISSALS TABLE (Per-user seen & removed announcements)
CREATE TABLE IF NOT EXISTS `announcement_dismissals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `announcement_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `dismissed_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `unique_announcement_user_dismissal` (`announcement_id`, `user_id`),
  CONSTRAINT `fk_dismiss_announcement` FOREIGN KEY (`announcement_id`) REFERENCES `announcements` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_dismiss_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  INDEX `idx_dismiss_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- INITIAL SEED DATA
-- Default Passwords:
-- Admin: admin@oms.com / admin123
-- Manager: manager@oms.com / manager123
-- Employees: alex@oms.com / employee123, sarah@oms.com / employee123
-- =====================================================

INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `department`) VALUES
(1, 'System Administrator', 'admin@oms.com', '$2a$10$7n0lAlijvyWpCGD.OJi/vexs8vtMRbFJG2Ib9n1JvMEivM51SIu92', 'admin', 'Management'),
(2, 'Alex Johnson', 'alex@oms.com', '$2a$10$47LcpvlZgOWKK7/H1wIF8u3Nqh2DDABJ6PwbclHNbG3QNd5XvTEDm', 'employee', 'Engineering'),
(3, 'Sarah Connor', 'sarah@oms.com', '$2a$10$47LcpvlZgOWKK7/H1wIF8u3Nqh2DDABJ6PwbclHNbG3QNd5XvTEDm', 'employee', 'Human Resources'),
(4, 'Operations Manager', 'manager@oms.com', '$2a$10$kHUrOzxVbvY.fzpQXDWGKO1OawJ2pzYqqNj5lWgFuuDnweKKPTBw2', 'manager', 'Operations');

INSERT INTO `attendance` (`user_id`, `date`, `punch_in`, `punch_out`, `status`) VALUES
(2, CURRENT_DATE(), '09:05:00', NULL, 'present'),
(3, CURRENT_DATE(), '08:55:00', '17:30:00', 'present');

INSERT INTO `leaves` (`user_id`, `reason`, `start_date`, `end_date`, `status`) VALUES
(2, 'Attending family medical appointment', DATE_ADD(CURRENT_DATE(), INTERVAL 3 DAY), DATE_ADD(CURRENT_DATE(), INTERVAL 4 DAY), 'pending'),
(3, 'Annual personal leave trip', DATE_ADD(CURRENT_DATE(), INTERVAL 10 DAY), DATE_ADD(CURRENT_DATE(), INTERVAL 15 DAY), 'approved');

INSERT INTO `tasks` (`assigned_to`, `title`, `description`, `status`, `due_date`) VALUES
(2, 'Implement JWT Authentication Service', 'Build token generation and refresh logic in Node.js backend', 'in-progress', DATE_ADD(CURRENT_DATE(), INTERVAL 2 DAY)),
(2, 'Database indexing and optimization', 'Profile query plans on attendance and leaves tables', 'pending', DATE_ADD(CURRENT_DATE(), INTERVAL 5 DAY)),
(3, 'Quarterly HR Compliance Review', 'Compile employee attendance and leave logs for audit', 'pending', DATE_ADD(CURRENT_DATE(), INTERVAL 7 DAY));
