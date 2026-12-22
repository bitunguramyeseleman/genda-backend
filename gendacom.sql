-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 22, 2026 at 02:36 PM
-- Server version: 10.11.19-MariaDB
-- PHP Version: 8.3.37

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `gendacom`
--

-- --------------------------------------------------------

--
-- Table structure for table `admin_invitations`
--

CREATE TABLE `admin_invitations` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `invited_by` char(36) NOT NULL,
  `invitee_name` varchar(150) DEFAULT NULL,
  `invitee_phone` varchar(25) NOT NULL,
  `invitee_email` varchar(190) DEFAULT NULL,
  `token_hash` varchar(255) NOT NULL,
  `status` enum('pending','accepted','expired','revoked') NOT NULL DEFAULT 'pending',
  `expires_at` datetime NOT NULL,
  `accepted_user_id` char(36) DEFAULT NULL,
  `accepted_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `admin_invitations`
--

INSERT INTO `admin_invitations` (`id`, `agency_id`, `invited_by`, `invitee_name`, `invitee_phone`, `invitee_email`, `token_hash`, `status`, `expires_at`, `accepted_user_id`, `accepted_at`, `created_at`) VALUES
('621c690a-e2ac-4e86-8908-6198b1f9238f', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'Test Agency Manager', '0780000000', 'manager@example.com', '993946c761159a47bf49f84708bc3ae326461df888b1b655fa1f54373d5fc1b9', 'accepted', '2026-12-15 14:54:44', '05257731-5731-40c2-b301-baccba107bcd', '2026-12-14 14:57:32', '2026-12-14 12:54:44');

-- --------------------------------------------------------

--
-- Table structure for table `agencies`
--

CREATE TABLE `agencies` (
  `id` char(36) NOT NULL,
  `name` varchar(180) NOT NULL,
  `registration_number` varchar(100) DEFAULT NULL,
  `phone` varchar(25) NOT NULL,
  `email` varchar(190) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `status` enum('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
  `created_by` char(36) DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `agencies`
--

INSERT INTO `agencies` (`id`, `name`, `registration_number`, `phone`, `email`, `address`, `status`, `created_by`, `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`, `updated_at`) VALUES
('aa2f734b-f7b9-11f1-baf7-d0ad085b7673', 'GendaCom Test Agency', 'GC-TEST-001', '0000000000', NULL, 'Kigali, Rwanda', 'approved', '2b5674f6-1edf-443e-b6d6-5f295661b339', '2b5674f6-1edf-443e-b6d6-5f295661b339', '2026-12-14 14:41:16', NULL, '2026-12-14 12:27:02', '2026-12-14 12:41:16');

-- --------------------------------------------------------

--
-- Table structure for table `agency_admins`
--

CREATE TABLE `agency_admins` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `assigned_by` char(36) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `agency_admins`
--

INSERT INTO `agency_admins` (`id`, `agency_id`, `user_id`, `assigned_by`, `is_active`, `created_at`, `updated_at`) VALUES
('8c03e8bd-7ed2-4afe-a7ba-455de13ec319', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', '05257731-5731-40c2-b301-baccba107bcd', '2b5674f6-1edf-443e-b6d6-5f295661b339', 1, '2026-12-14 12:57:32', '2026-12-14 12:57:32');

-- --------------------------------------------------------

--
-- Table structure for table `agency_documents`
--

CREATE TABLE `agency_documents` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `document_type` varchar(100) NOT NULL,
  `document_name` varchar(180) NOT NULL,
  `file_url` varchar(500) NOT NULL,
  `verification_status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `uploaded_by` char(36) DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `review_note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `agency_payment_methods`
--

CREATE TABLE `agency_payment_methods` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `method_type` enum('mobile_money','bank_transfer','cash','other') NOT NULL,
  `provider_name` varchar(100) NOT NULL,
  `account_name` varchar(180) DEFAULT NULL,
  `account_number` varchar(100) DEFAULT NULL,
  `merchant_code` varchar(100) DEFAULT NULL,
  `instructions` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `agency_payment_methods`
--

INSERT INTO `agency_payment_methods` (`id`, `agency_id`, `method_type`, `provider_name`, `account_name`, `account_number`, `merchant_code`, `instructions`, `is_active`, `created_at`, `updated_at`) VALUES
('965fe851-a6a0-4c00-97b6-c904fd9eb01e', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', 'mobile_money', 'MTN Money', 'BTSE', '1503697', NULL, 'Click on pay', 1, '2026-12-18 11:19:05', '2026-12-18 11:19:05');

-- --------------------------------------------------------

--
-- Table structure for table `agency_route_segment_prices`
--

CREATE TABLE `agency_route_segment_prices` (
  `id` char(36) NOT NULL,
  `route_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `from_route_stop_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `to_route_stop_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `price` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `agency_route_segment_prices`
--

INSERT INTO `agency_route_segment_prices` (`id`, `route_id`, `from_route_stop_id`, `to_route_stop_id`, `price`, `currency`, `created_at`) VALUES
('552929b3-653c-497d-b69f-66155ab85598', '00b82710-6a58-4588-98b5-f6d7a6bbb287', '0bcbdbfe-9f27-4110-93e9-c1a90e73961f', 'b5c72da7-ce96-4d52-b49d-33d6372203e0', 2100.00, 'RWF', '2026-12-22 15:18:15'),
('9bfba6a4-8f84-4512-a3a2-55c20c5b97b7', '00b82710-6a58-4588-98b5-f6d7a6bbb287', '2afc6103-0156-4dae-9df2-cac1d04b9cd0', '0bcbdbfe-9f27-4110-93e9-c1a90e73961f', 3200.00, 'RWF', '2026-12-22 15:18:15');

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `actor_user_id` char(36) DEFAULT NULL,
  `action` varchar(120) NOT NULL,
  `entity_type` varchar(100) NOT NULL,
  `entity_id` char(36) DEFAULT NULL,
  `old_values` longtext DEFAULT NULL,
  `new_values` longtext DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `auth_tokens`
--

CREATE TABLE `auth_tokens` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `token_hash` varchar(255) NOT NULL,
  `token_type` enum('email_verification','phone_verification','password_reset','refresh_token') NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `id` char(36) NOT NULL,
  `booking_reference` varchar(40) NOT NULL,
  `user_id` char(36) NOT NULL,
  `trip_id` char(36) NOT NULL,
  `boarding_route_stop_id` char(36) NOT NULL,
  `alighting_route_stop_id` char(36) NOT NULL,
  `status` enum('pending','confirmed','cancelled','expired','completed') NOT NULL DEFAULT 'pending',
  `total_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `expires_at` datetime DEFAULT NULL,
  `confirmed_at` datetime DEFAULT NULL,
  `cancelled_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`id`, `booking_reference`, `user_id`, `trip_id`, `boarding_route_stop_id`, `alighting_route_stop_id`, `status`, `total_amount`, `currency`, `expires_at`, `confirmed_at`, `cancelled_at`, `created_at`, `updated_at`) VALUES
('128810b3-02b5-4cee-9f26-a8e13d553aca', 'GC-1797590253027-6312C9AC', 'a678aa37-5139-4966-8845-a2a9d904ebe0', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '2afc6103-0156-4dae-9df2-cac1d04b9cd0', '0bcbdbfe-9f27-4110-93e9-c1a90e73961f', 'pending', 2000.00, 'RWF', '2026-12-18 12:47:33', NULL, NULL, '2026-12-18 10:37:33', '2026-12-18 10:37:33'),
('2c5e4567-9b39-41ff-b36c-c6cd44d80682', 'GC-1797596187658-3695D8C5', 'a678aa37-5139-4966-8845-a2a9d904ebe0', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '2afc6103-0156-4dae-9df2-cac1d04b9cd0', 'b5c72da7-ce96-4d52-b49d-33d6372203e0', 'confirmed', 5500.00, 'RWF', '2026-12-18 14:26:27', NULL, NULL, '2026-12-18 12:16:27', '2026-12-18 12:17:00'),
('46cda1ab-2895-4da9-96df-7d7979d21d23', 'GC-1797592884457-7DFE0C86', 'a678aa37-5139-4966-8845-a2a9d904ebe0', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '2afc6103-0156-4dae-9df2-cac1d04b9cd0', 'b5c72da7-ce96-4d52-b49d-33d6372203e0', 'pending', 5500.00, 'RWF', '2026-12-18 13:31:24', NULL, NULL, '2026-12-18 11:21:24', '2026-12-18 11:21:24'),
('5b2d2100-7084-48eb-bdfb-90a569251670', 'GC-1797591603256-F8502999', 'a678aa37-5139-4966-8845-a2a9d904ebe0', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '2afc6103-0156-4dae-9df2-cac1d04b9cd0', 'b5c72da7-ce96-4d52-b49d-33d6372203e0', 'pending', 5500.00, 'RWF', '2026-12-18 13:10:03', NULL, NULL, '2026-12-18 11:00:03', '2026-12-18 11:00:03'),
('5f349a4d-692c-46c6-942d-9759aab0c7aa', 'GC-1797593443284-B3E98E1B', 'a678aa37-5139-4966-8845-a2a9d904ebe0', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '2afc6103-0156-4dae-9df2-cac1d04b9cd0', 'b5c72da7-ce96-4d52-b49d-33d6372203e0', 'confirmed', 5500.00, 'RWF', '2026-12-18 13:40:43', NULL, NULL, '2026-12-18 11:30:43', '2026-12-18 12:03:25');

-- --------------------------------------------------------

--
-- Table structure for table `booking_seats`
--

CREATE TABLE `booking_seats` (
  `id` char(36) NOT NULL,
  `booking_id` char(36) NOT NULL,
  `trip_seat_id` char(36) NOT NULL,
  `seat_price` decimal(12,2) NOT NULL,
  `status` enum('held','booked','cancelled','expired') NOT NULL DEFAULT 'held',
  `hold_expires_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `booking_seats`
--

INSERT INTO `booking_seats` (`id`, `booking_id`, `trip_seat_id`, `seat_price`, `status`, `hold_expires_at`, `created_at`, `updated_at`) VALUES
('2407d881-314c-4b9c-a777-bac991852b3c', '2c5e4567-9b39-41ff-b36c-c6cd44d80682', '27489767-0927-4169-90be-39307d53c0b4', 5500.00, 'booked', NULL, '2026-12-18 12:16:27', '2026-12-18 12:17:00'),
('2598e39b-49d5-4a9a-9c34-9cdd0344046b', '5b2d2100-7084-48eb-bdfb-90a569251670', '27489767-0927-4169-90be-39307d53c0b4', 5500.00, 'held', '2026-12-18 13:10:03', '2026-12-18 11:00:03', '2026-12-18 11:00:03'),
('7fe4c2a7-5bf6-4d69-b8bc-dbadbfccda1b', '5f349a4d-692c-46c6-942d-9759aab0c7aa', '6308e148-9e19-481d-8100-b236584c74c0', 5500.00, 'booked', NULL, '2026-12-18 11:30:43', '2026-12-18 12:03:25'),
('95e3bcfb-81df-4b25-b85a-87b3b38d7760', '128810b3-02b5-4cee-9f26-a8e13d553aca', '27489767-0927-4169-90be-39307d53c0b4', 2000.00, 'held', '2026-12-18 12:47:33', '2026-12-18 10:37:33', '2026-12-18 10:37:33'),
('f4b6d8f3-46a6-40a3-8353-6e62c582924c', '46cda1ab-2895-4da9-96df-7d7979d21d23', '27489767-0927-4169-90be-39307d53c0b4', 5500.00, 'held', '2026-12-18 13:31:24', '2026-12-18 11:21:24', '2026-12-18 11:21:24');

-- --------------------------------------------------------

--
-- Table structure for table `buses`
--

CREATE TABLE `buses` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `plate_number` varchar(40) NOT NULL,
  `bus_name` varchar(150) NOT NULL,
  `bus_type` varchar(80) NOT NULL DEFAULT 'Standard',
  `status` enum('active','inactive','maintenance') NOT NULL DEFAULT 'active',
  `created_by` char(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `buses`
--

INSERT INTO `buses` (`id`, `agency_id`, `plate_number`, `bus_name`, `bus_type`, `status`, `created_by`, `created_at`, `updated_at`) VALUES
('e896ef68-4980-4b7d-82de-1cd0937de281', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', 'RAB 204 C', 'RITCO', 'Standard', 'active', '05257731-5731-40c2-b301-baccba107bcd', '2026-12-14 13:46:33', '2026-12-22 13:27:09');

-- --------------------------------------------------------

--
-- Table structure for table `bus_seats`
--

CREATE TABLE `bus_seats` (
  `id` char(36) NOT NULL,
  `bus_id` char(36) NOT NULL,
  `seat_number` varchar(20) NOT NULL,
  `seat_type` enum('standard','vip','accessible') NOT NULL DEFAULT 'standard',
  `seat_row` int(10) UNSIGNED DEFAULT NULL,
  `seat_column` int(10) UNSIGNED DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `bus_seats`
--

INSERT INTO `bus_seats` (`id`, `bus_id`, `seat_number`, `seat_type`, `seat_row`, `seat_column`, `is_active`, `created_at`) VALUES
('0ac33c88-c7d3-4398-9e3c-c7344e4ac466', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B4', 'standard', 2, 4, 1, '2026-12-14 14:08:00'),
('1a0156bc-e262-41f5-9728-291d69fbc146', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F1', 'standard', 6, 1, 1, '2026-12-14 14:08:00'),
('1fae426f-acd2-410f-9f1e-5f4ff1b5664c', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C2', 'standard', 3, 2, 1, '2026-12-14 14:08:00'),
('237c7b88-3dce-40d3-8855-189fc01b2c2e', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C4', 'standard', 3, 4, 1, '2026-12-14 14:08:00'),
('315afd71-7ac9-44b2-9740-38cff40f474f', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D5', 'standard', 4, 5, 1, '2026-12-14 14:08:00'),
('46b0bacc-66cc-42b4-9d4e-e7d14fa09c76', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C1', 'standard', 3, 1, 1, '2026-12-14 14:08:00'),
('492e349a-8715-4aad-84d1-b61270a1f318', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A2', 'standard', 1, 2, 1, '2026-12-14 14:08:00'),
('4dc01faa-c1fb-4273-9463-3a0b670c4dbd', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F4', 'standard', 6, 4, 1, '2026-12-14 14:08:00'),
('5f3f72e8-63df-4228-b6cc-021e6c85c63a', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E5', 'standard', 5, 5, 1, '2026-12-14 14:08:00'),
('6c43f075-8713-4d0b-abfa-6edb2e59271d', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D3', 'standard', 4, 3, 1, '2026-12-14 14:08:00'),
('7207fa1d-4cad-47ac-ac33-ecb860c70912', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A5', 'standard', 1, 5, 1, '2026-12-14 14:08:00'),
('789ef4cb-361f-452a-8f49-f3b95cfd3e1f', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E3', 'standard', 5, 3, 1, '2026-12-14 14:08:00'),
('98cc7d39-e4db-4f43-b960-f27242f0e9f8', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A1', 'standard', 1, 1, 1, '2026-12-14 14:08:00'),
('a4a15a98-fc24-4cd6-95b3-28d4768b4dfc', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D1', 'standard', 4, 1, 1, '2026-12-14 14:08:00'),
('ab20c1e4-b5d6-4ade-90d0-e71ac4a47871', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B5', 'standard', 2, 5, 1, '2026-12-14 14:08:00'),
('b3a25eb3-7000-46a2-b822-0b24399dd17b', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A4', 'standard', 1, 4, 1, '2026-12-14 14:08:00'),
('b40c0c96-4a07-4a57-8243-cf4edd616e61', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B1', 'standard', 2, 1, 1, '2026-12-14 14:08:00'),
('bbadccf6-4952-473b-8174-a7c76f1afc19', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E1', 'standard', 5, 1, 1, '2026-12-14 14:08:00'),
('bf09deb9-fd61-4ada-8e1f-f0bcc4f749dc', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D2', 'standard', 4, 2, 1, '2026-12-14 14:08:00'),
('cc679e3c-c648-4b2f-b3e7-874584293f1c', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'D4', 'standard', 4, 4, 1, '2026-12-14 14:08:00'),
('ce934307-4a1d-40be-9843-6c0e1abb741d', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F2', 'standard', 6, 2, 1, '2026-12-14 14:08:00'),
('d9d661d5-1f8d-4f8f-8397-473c660f5080', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'A3', 'standard', 1, 3, 1, '2026-12-14 14:08:00'),
('da68b2b6-7744-46f7-bea1-b30ef4f463fc', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B3', 'standard', 2, 3, 1, '2026-12-14 14:08:00'),
('db37732f-3cdd-49e1-9613-ca3a6152598d', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C5', 'standard', 3, 5, 1, '2026-12-14 14:08:00'),
('dde71193-5a6b-4fa7-9f99-98504cfde75d', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'C3', 'standard', 3, 3, 1, '2026-12-14 14:08:00'),
('e8a61f2b-bedb-4a8d-a6cb-e4326457a987', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'B2', 'standard', 2, 2, 1, '2026-12-14 14:08:00'),
('f4580426-63e1-4de8-aa8b-bb3582ed26ba', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'F3', 'standard', 6, 3, 1, '2026-12-14 14:08:00'),
('fcb7d96d-162f-4a86-a74b-2c442665e944', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E4', 'standard', 5, 4, 1, '2026-12-14 14:08:00'),
('ff26ceff-c0b9-4dd5-b464-54bb77b0d717', 'e896ef68-4980-4b7d-82de-1cd0937de281', 'E2', 'standard', 5, 2, 1, '2026-12-14 14:08:00');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `title` varchar(180) NOT NULL,
  `message` text NOT NULL,
  `notification_type` enum('booking','payment','trip','system','general') NOT NULL DEFAULT 'general',
  `channel` enum('in_app','sms','email') NOT NULL DEFAULT 'in_app',
  `status` enum('unread','read','sent','failed') NOT NULL DEFAULT 'unread',
  `read_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` char(36) NOT NULL,
  `booking_id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `agency_payment_method_id` char(36) DEFAULT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `provider_name` varchar(100) NOT NULL,
  `provider_reference` varchar(180) DEFAULT NULL,
  `status` enum('pending','processing','successful','failed','cancelled','refunded') NOT NULL DEFAULT 'pending',
  `transaction_details` longtext DEFAULT NULL,
  `paid_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `booking_id`, `agency_id`, `agency_payment_method_id`, `amount`, `currency`, `provider_name`, `provider_reference`, `status`, `transaction_details`, `paid_at`, `created_at`, `updated_at`) VALUES
('73b160eb-e24f-43c1-a8f2-8fa81244f099', '2c5e4567-9b39-41ff-b36c-c6cd44d80682', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', '965fe851-a6a0-4c00-97b6-c904fd9eb01e', 5500.00, 'RWF', 'MTN Money', '1111', 'successful', '{\"methodType\":\"mobile_money\",\"providerName\":\"MTN Money\",\"createdFrom\":\"passenger_checkout\",\"customerSubmittedReference\":\"1111\",\"referenceSubmittedAt\":\"2026-12-18T12:16:52.635Z\"}', '2026-12-18 14:17:00', '2026-12-18 12:16:32', '2026-12-18 12:17:00'),
('f462e88b-90b3-4597-9de3-e2009c5bb825', '5f349a4d-692c-46c6-942d-9759aab0c7aa', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', '965fe851-a6a0-4c00-97b6-c904fd9eb01e', 5500.00, 'RWF', 'MTN Money', 'f462e88b-90b3-4597-9de3-e2009c5bb825', 'successful', '{\"methodType\":\"mobile_money\",\"providerName\":\"MTN Money\",\"createdFrom\":\"passenger_checkout\",\"customerSubmittedReference\":\"f462e88b-90b3-4597-9de3-e2009c5bb825\",\"referenceSubmittedAt\":\"2026-12-18T11:34:10.188Z\"}', '2026-12-18 14:03:25', '2026-12-18 11:31:01', '2026-12-18 12:03:25');

-- --------------------------------------------------------

--
-- Table structure for table `payment_webhook_events`
--

CREATE TABLE `payment_webhook_events` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `payment_id` char(36) DEFAULT NULL,
  `provider_name` varchar(100) NOT NULL,
  `event_id` varchar(190) NOT NULL,
  `event_type` varchar(120) NOT NULL,
  `payload` longtext NOT NULL,
  `processing_status` enum('received','processed','failed') NOT NULL DEFAULT 'received',
  `processed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `refunds`
--

CREATE TABLE `refunds` (
  `id` char(36) NOT NULL,
  `payment_id` char(36) NOT NULL,
  `booking_id` char(36) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `reason` text NOT NULL,
  `status` enum('requested','approved','rejected','processing','completed','failed') NOT NULL DEFAULT 'requested',
  `requested_by` char(36) DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `processed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `description`, `created_at`) VALUES
(1, 'super_admin', 'Controls and manages the entire GendaCom platform.', '2026-12-14 11:13:33'),
(2, 'agency_admin', 'Manages only the agency assigned to this administrator.', '2026-12-14 11:13:33'),
(3, 'passenger', 'Can search trips and book bus tickets.', '2026-12-14 11:13:33');

-- --------------------------------------------------------

--
-- Table structure for table `routes`
--

CREATE TABLE `routes` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `name` varchar(180) NOT NULL,
  `origin_station_id` char(36) NOT NULL,
  `destination_station_id` char(36) NOT NULL,
  `estimated_duration_minutes` int(10) UNSIGNED DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `is_system_generated` tinyint(1) NOT NULL DEFAULT 0,
  `created_by` char(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `routes`
--

INSERT INTO `routes` (`id`, `agency_id`, `name`, `origin_station_id`, `destination_station_id`, `estimated_duration_minutes`, `status`, `is_system_generated`, `created_by`, `created_at`, `updated_at`) VALUES
('00b82710-6a58-4588-98b5-f6d7a6bbb287', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', 'Kigali - Muhanga - Huye Test 2.', '2ad0767f-fac0-11f1-8ea1-d0ad085b7673', '2ad0bb77-fac0-11f1-8ea1-d0ad085b7673', 240, 'active', 0, '05257731-5731-40c2-b301-baccba107bcd', '2026-12-18 09:12:02', '2026-12-18 09:12:02'),
('779b3278-d889-4565-87dd-03d43522cb5f', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', 'Kigali - Huye Express', '2ad0767f-fac0-11f1-8ea1-d0ad085b7673', '82a39717-fac2-11f1-8ea1-d0ad085b7673', 180, 'active', 0, '05257731-5731-40c2-b301-baccba107bcd', '2026-12-18 08:53:19', '2026-12-18 09:34:34'),
('8ef43ff7-e13d-4cae-b0ce-2f32e49da865', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', 'Kigali - Muhanga - Huye', '7eb22404-fac2-11f1-8ea1-d0ad085b7673', '2ad0bb77-fac0-11f1-8ea1-d0ad085b7673', 240, 'active', 0, '05257731-5731-40c2-b301-baccba107bcd', '2026-12-18 09:10:08', '2026-12-18 09:10:08');

-- --------------------------------------------------------

--
-- Table structure for table `route_stops`
--

CREATE TABLE `route_stops` (
  `id` char(36) NOT NULL,
  `route_id` char(36) NOT NULL,
  `station_id` char(36) NOT NULL,
  `stop_order` int(10) UNSIGNED NOT NULL,
  `arrival_offset_minutes` int(10) UNSIGNED DEFAULT NULL,
  `departure_offset_minutes` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `route_stops`
--

INSERT INTO `route_stops` (`id`, `route_id`, `station_id`, `stop_order`, `arrival_offset_minutes`, `departure_offset_minutes`, `created_at`) VALUES
('0bcbdbfe-9f27-4110-93e9-c1a90e73961f', '00b82710-6a58-4588-98b5-f6d7a6bbb287', '7eb22404-fac2-11f1-8ea1-d0ad085b7673', 2, NULL, NULL, '2026-12-18 09:12:02'),
('0d011666-1cd5-4601-bace-962ff71b2e78', '779b3278-d889-4565-87dd-03d43522cb5f', '2ad0767f-fac0-11f1-8ea1-d0ad085b7673', 1, NULL, NULL, '2026-12-18 09:34:34'),
('2afc6103-0156-4dae-9df2-cac1d04b9cd0', '00b82710-6a58-4588-98b5-f6d7a6bbb287', '2ad0767f-fac0-11f1-8ea1-d0ad085b7673', 1, NULL, NULL, '2026-12-18 09:12:02'),
('3b8c4df1-ba75-4e3c-b061-84c1e19757ca', '8ef43ff7-e13d-4cae-b0ce-2f32e49da865', '7eb22404-fac2-11f1-8ea1-d0ad085b7673', 1, NULL, NULL, '2026-12-18 09:10:08'),
('9cbeb2bb-977b-4a08-84f8-9c235cfbc142', '779b3278-d889-4565-87dd-03d43522cb5f', '82a39717-fac2-11f1-8ea1-d0ad085b7673', 3, NULL, NULL, '2026-12-18 09:34:34'),
('a756916e-db3d-41c6-8994-9c3afbc9e64e', '8ef43ff7-e13d-4cae-b0ce-2f32e49da865', '2ad0bb77-fac0-11f1-8ea1-d0ad085b7673', 2, NULL, NULL, '2026-12-18 09:10:08'),
('b5c72da7-ce96-4d52-b49d-33d6372203e0', '00b82710-6a58-4588-98b5-f6d7a6bbb287', '2ad0bb77-fac0-11f1-8ea1-d0ad085b7673', 3, NULL, NULL, '2026-12-18 09:12:02'),
('db71d447-d602-46ae-862f-6f8b296ca0cc', '779b3278-d889-4565-87dd-03d43522cb5f', '7eb22404-fac2-11f1-8ea1-d0ad085b7673', 2, NULL, NULL, '2026-12-18 09:34:34');

-- --------------------------------------------------------

--
-- Table structure for table `stations`
--

CREATE TABLE `stations` (
  `id` char(36) NOT NULL,
  `name` varchar(150) NOT NULL,
  `city` varchar(100) NOT NULL,
  `district` varchar(100) DEFAULT NULL,
  `country` varchar(100) NOT NULL DEFAULT 'Rwanda',
  `address` varchar(255) DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `stations`
--

INSERT INTO `stations` (`id`, `name`, `city`, `district`, `country`, `address`, `latitude`, `longitude`, `is_active`, `created_at`, `updated_at`) VALUES
('2ad0767f-fac0-11f1-8ea1-d0ad085b7673', 'Nyabugogo Bus Park', 'Kigali', NULL, 'Rwanda', NULL, NULL, NULL, 1, '2026-12-18 08:51:08', '2026-12-18 08:51:08'),
('2ad0bb77-fac0-11f1-8ea1-d0ad085b7673', 'Huye Bus Station', 'Huye', NULL, 'Rwanda', NULL, NULL, NULL, 1, '2026-12-18 08:51:08', '2026-12-18 08:51:08'),
('7eb22404-fac2-11f1-8ea1-d0ad085b7673', 'Muhanga Test Station', 'Muhanga', NULL, 'Rwanda', NULL, NULL, NULL, 1, '2026-12-18 09:07:48', '2026-12-18 09:07:48'),
('82a39717-fac2-11f1-8ea1-d0ad085b7673', 'Muhanga Test Station', 'Muhanga', NULL, 'Rwanda', NULL, NULL, NULL, 1, '2026-12-18 09:07:54', '2026-12-18 09:07:54');

-- --------------------------------------------------------

--
-- Table structure for table `tickets`
--

CREATE TABLE `tickets` (
  `id` char(36) NOT NULL,
  `booking_id` char(36) NOT NULL,
  `booking_seat_id` char(36) NOT NULL,
  `ticket_number` varchar(60) NOT NULL,
  `qr_code_data` text NOT NULL,
  `status` enum('valid','used','cancelled','expired') NOT NULL DEFAULT 'valid',
  `issued_at` datetime NOT NULL DEFAULT current_timestamp(),
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tickets`
--

INSERT INTO `tickets` (`id`, `booking_id`, `booking_seat_id`, `ticket_number`, `qr_code_data`, `status`, `issued_at`, `used_at`, `created_at`) VALUES
('93b82173-4fdf-44e2-8747-51f988469f66', '5f349a4d-692c-46c6-942d-9759aab0c7aa', '7fe4c2a7-5bf6-4d69-b8bc-dbadbfccda1b', 'GC-C594668D0A75', '{\"type\":\"GENDACOM_TICKET\",\"ticketId\":\"93b82173-4fdf-44e2-8747-51f988469f66\",\"token\":\"b0c5ad4e-ce52-4559-a7d1-8e045c2e7e79\"}', 'valid', '2026-12-18 14:03:25', NULL, '2026-12-18 12:03:25'),
('e44b2909-a8c7-4a28-9189-a48b0818f9be', '2c5e4567-9b39-41ff-b36c-c6cd44d80682', '2407d881-314c-4b9c-a777-bac991852b3c', 'GC-5D8E3403ACAF', '{\"type\":\"GENDACOM_TICKET\",\"ticketId\":\"e44b2909-a8c7-4a28-9189-a48b0818f9be\",\"token\":\"44e1b692-5dc6-451b-96f0-168514732011\"}', 'valid', '2026-12-18 14:17:00', NULL, '2026-12-18 12:17:00');

-- --------------------------------------------------------

--
-- Table structure for table `trips`
--

CREATE TABLE `trips` (
  `id` char(36) NOT NULL,
  `agency_id` char(36) NOT NULL,
  `route_id` char(36) NOT NULL,
  `bus_id` char(36) NOT NULL,
  `departure_at` datetime NOT NULL,
  `arrival_at` datetime NOT NULL,
  `base_price` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `status` enum('scheduled','boarding','departed','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  `created_by` char(36) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `trips`
--

INSERT INTO `trips` (`id`, `agency_id`, `route_id`, `bus_id`, `departure_at`, `arrival_at`, `base_price`, `currency`, `status`, `created_by`, `created_at`, `updated_at`) VALUES
('69a7eda6-6aea-437a-ac2d-0b26873023c9', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', '779b3278-d889-4565-87dd-03d43522cb5f', 'e896ef68-4980-4b7d-82de-1cd0937de281', '2026-12-22 13:40:00', '2026-12-22 15:30:00', 4700.00, 'RWF', 'scheduled', '05257731-5731-40c2-b301-baccba107bcd', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'aa2f734b-f7b9-11f1-baf7-d0ad085b7673', '00b82710-6a58-4588-98b5-f6d7a6bbb287', 'e896ef68-4980-4b7d-82de-1cd0937de281', '2026-12-19 08:00:00', '2026-12-19 12:00:00', 5500.00, 'RWF', 'scheduled', '05257731-5731-40c2-b301-baccba107bcd', '2026-12-18 09:59:47', '2026-12-18 09:59:47');

-- --------------------------------------------------------

--
-- Table structure for table `trip_route_segments`
--

CREATE TABLE `trip_route_segments` (
  `id` char(36) NOT NULL,
  `trip_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `route_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `segment_order` smallint(5) UNSIGNED NOT NULL,
  `route_name_snapshot` varchar(180) NOT NULL,
  `price` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `trip_seats`
--

CREATE TABLE `trip_seats` (
  `id` char(36) NOT NULL,
  `trip_id` char(36) NOT NULL,
  `bus_seat_id` char(36) NOT NULL,
  `status` enum('available','blocked') NOT NULL DEFAULT 'available',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `trip_seats`
--

INSERT INTO `trip_seats` (`id`, `trip_id`, `bus_seat_id`, `status`, `created_at`, `updated_at`) VALUES
('069fb10e-11d7-48ac-8f28-b36b66210624', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'da68b2b6-7744-46f7-bea1-b30ef4f463fc', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('0817661b-161f-4958-aeb7-f92bc139ea84', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'a4a15a98-fc24-4cd6-95b3-28d4768b4dfc', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('08842a6b-4bb5-47d1-a6f2-3d082e6d39b9', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'ab20c1e4-b5d6-4ade-90d0-e71ac4a47871', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('0a77a321-6230-4c4c-8a5e-b8f503c3e1d1', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'ab20c1e4-b5d6-4ade-90d0-e71ac4a47871', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('0a78595b-6091-45a2-9bc9-4024346c7677', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'fcb7d96d-162f-4a86-a74b-2c442665e944', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('100809b1-15db-4568-a925-11452b7cce3b', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'bbadccf6-4952-473b-8174-a7c76f1afc19', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('1278d42c-4658-49ba-9060-aa77076fc037', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'ff26ceff-c0b9-4dd5-b464-54bb77b0d717', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('12a4d2e1-d8d8-4bad-af84-dbfc8664f75e', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'f4580426-63e1-4de8-aa8b-bb3582ed26ba', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('16ed4364-eece-4b29-b85f-c26379d045bf', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'cc679e3c-c648-4b2f-b3e7-874584293f1c', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('220c50f1-73eb-49db-943f-0fc3fbebbad8', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'db37732f-3cdd-49e1-9613-ca3a6152598d', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('22cb8e9f-8018-4204-9fc4-a2db5abe8084', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'b3a25eb3-7000-46a2-b822-0b24399dd17b', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('27489767-0927-4169-90be-39307d53c0b4', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '98cc7d39-e4db-4f43-b960-f27242f0e9f8', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('370c4976-93f0-4985-aec3-ae708c789563', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '6c43f075-8713-4d0b-abfa-6edb2e59271d', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('38b247ed-32e7-44a4-8974-261e55d61997', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '315afd71-7ac9-44b2-9740-38cff40f474f', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('3af97067-1612-4622-8552-975f15566eb4', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '315afd71-7ac9-44b2-9740-38cff40f474f', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('3ebb2663-facb-409c-a0e5-f92e39b2fde0', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '237c7b88-3dce-40d3-8855-189fc01b2c2e', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('440bc297-22a5-4ed5-90b7-b1974db1d8cd', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'ce934307-4a1d-40be-9843-6c0e1abb741d', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('47f483df-39d0-45ee-859f-b62c7944edd3', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'dde71193-5a6b-4fa7-9f99-98504cfde75d', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('4860da62-6c78-4cf3-aa44-9c1cf013422d', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'dde71193-5a6b-4fa7-9f99-98504cfde75d', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('4bd6cb4b-c391-4a54-95de-c1e8539bb409', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'f4580426-63e1-4de8-aa8b-bb3582ed26ba', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('4e914f44-a5da-4f87-a04e-50c0448bb77a', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'b3a25eb3-7000-46a2-b822-0b24399dd17b', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('527d5973-3f1e-4c99-9cb1-81ac7b506ea1', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '1a0156bc-e262-41f5-9728-291d69fbc146', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('5298b539-bee9-43fd-8664-842ddcc26c6d', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'a4a15a98-fc24-4cd6-95b3-28d4768b4dfc', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('5649c134-aa9e-4b5e-a72c-f34c0f8ebca2', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '789ef4cb-361f-452a-8f49-f3b95cfd3e1f', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('567c08da-fede-47f0-86f6-ea805d3a07e0', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '7207fa1d-4cad-47ac-ac33-ecb860c70912', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('5af2e207-4dd3-4cae-9f49-2bc682968549', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'ce934307-4a1d-40be-9843-6c0e1abb741d', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('5c6b82bd-c620-42ba-9b7c-fdc736815869', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '5f3f72e8-63df-4228-b6cc-021e6c85c63a', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('5dc15500-bb45-419b-8c57-406bc783b82f', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'db37732f-3cdd-49e1-9613-ca3a6152598d', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('6308e148-9e19-481d-8100-b236584c74c0', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '492e349a-8715-4aad-84d1-b61270a1f318', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('66daf4c2-909d-4c18-803d-b8eb96b77740', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '1a0156bc-e262-41f5-9728-291d69fbc146', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('68c311cc-c608-482c-b3d1-d1c8e892403e', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'e8a61f2b-bedb-4a8d-a6cb-e4326457a987', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('704f52c8-9a39-4503-b030-408033a50be9', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '6c43f075-8713-4d0b-abfa-6edb2e59271d', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('752bdc6e-46ff-4684-a5d1-cfdd6ba7272f', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'bf09deb9-fd61-4ada-8e1f-f0bcc4f749dc', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('76ed9ea4-d028-4901-b0ce-80fc4588c677', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'bf09deb9-fd61-4ada-8e1f-f0bcc4f749dc', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('78d0c75e-b465-462b-a9f0-229b5dcf3959', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '1fae426f-acd2-410f-9f1e-5f4ff1b5664c', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('863bda74-273a-4708-aeba-e34251d87b44', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'fcb7d96d-162f-4a86-a74b-2c442665e944', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('87092759-0578-459c-b43c-b920104f25d7', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'ff26ceff-c0b9-4dd5-b464-54bb77b0d717', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('8da0277b-5418-4802-8086-7e407c27a052', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '98cc7d39-e4db-4f43-b960-f27242f0e9f8', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('918b62d1-c825-4f91-809d-a54eced7ba84', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'e8a61f2b-bedb-4a8d-a6cb-e4326457a987', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('957152ec-1b2e-4397-98ec-c86760a4df31', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '5f3f72e8-63df-4228-b6cc-021e6c85c63a', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('964290a0-5070-4802-a266-b6e51d34b47f', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'd9d661d5-1f8d-4f8f-8397-473c660f5080', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('a0694e89-0402-4ec9-be5f-26e104719883', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '46b0bacc-66cc-42b4-9d4e-e7d14fa09c76', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('a1e32ba8-8867-47da-8487-64c6eb7031b3', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '7207fa1d-4cad-47ac-ac33-ecb860c70912', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('a5110e06-1d5b-4165-a643-b6dc7aa3879d', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '4dc01faa-c1fb-4273-9463-3a0b670c4dbd', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('b0a1449b-bac5-4abd-93ac-f06df272b2b9', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'd9d661d5-1f8d-4f8f-8397-473c660f5080', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('b876727c-5483-43b5-a496-4971614da473', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', 'b40c0c96-4a07-4a57-8243-cf4edd616e61', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('bb35e857-692b-4c5f-a203-e06d537d9d54', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'da68b2b6-7744-46f7-bea1-b30ef4f463fc', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('be4ec3a0-e3a0-46d3-9426-d06bab4602d9', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'b40c0c96-4a07-4a57-8243-cf4edd616e61', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('c48d03b0-f1c3-452e-9805-352b899a1805', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '46b0bacc-66cc-42b4-9d4e-e7d14fa09c76', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('c7fc6c27-018c-4c0d-a2c5-9e651938ebf9', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '0ac33c88-c7d3-4398-9e3c-c7344e4ac466', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('d61d4cf9-93f0-4d75-b3ce-f0eff84aa865', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '492e349a-8715-4aad-84d1-b61270a1f318', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('d730cbf4-0544-4f5f-a743-30b444865116', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '237c7b88-3dce-40d3-8855-189fc01b2c2e', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('d7a3735a-0af3-4da7-a0b9-4b1b859d7636', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '789ef4cb-361f-452a-8f49-f3b95cfd3e1f', 'available', '2026-12-18 09:59:48', '2026-12-18 09:59:48'),
('daf9103d-f27c-465c-ad68-584a4fbcab59', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '0ac33c88-c7d3-4398-9e3c-c7344e4ac466', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('e5d0afe4-2406-47e4-8005-6ab873819b0f', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '1fae426f-acd2-410f-9f1e-5f4ff1b5664c', 'available', '2026-12-18 09:59:47', '2026-12-18 09:59:47'),
('f10ad2d9-f583-48b3-99c3-251587f977bc', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '4dc01faa-c1fb-4273-9463-3a0b670c4dbd', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('f432f1fe-9a12-49a8-83d6-0209b8604161', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'bbadccf6-4952-473b-8174-a7c76f1afc19', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10'),
('fb789bc0-1f31-4348-938a-05c3462ad89f', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'cc679e3c-c648-4b2f-b3e7-874584293f1c', 'available', '2026-12-22 11:32:10', '2026-12-22 11:32:10');

-- --------------------------------------------------------

--
-- Table structure for table `trip_segment_prices`
--

CREATE TABLE `trip_segment_prices` (
  `id` char(36) NOT NULL,
  `trip_id` char(36) NOT NULL,
  `from_route_stop_id` char(36) NOT NULL,
  `to_route_stop_id` char(36) NOT NULL,
  `price` decimal(12,2) NOT NULL,
  `currency` char(3) NOT NULL DEFAULT 'RWF',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `trip_segment_prices`
--

INSERT INTO `trip_segment_prices` (`id`, `trip_id`, `from_route_stop_id`, `to_route_stop_id`, `price`, `currency`, `created_at`) VALUES
('0569480f-1faa-4b6a-9b9d-0ac2e04a9597', '69a7eda6-6aea-437a-ac2d-0b26873023c9', 'db71d447-d602-46ae-862f-6f8b296ca0cc', '9cbeb2bb-977b-4a08-84f8-9c235cfbc142', 1500.00, 'RWF', '2026-12-22 11:32:10'),
('3bde3586-919d-45cb-9bd4-3700e8c67835', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '0bcbdbfe-9f27-4110-93e9-c1a90e73961f', 'b5c72da7-ce96-4d52-b49d-33d6372203e0', 3500.00, 'RWF', '2026-12-18 09:59:47'),
('85b8f038-67d0-4b48-b86c-3a5013c8620c', 'ebaa8bfa-0cfa-4eab-92f5-95939b50758a', '2afc6103-0156-4dae-9df2-cac1d04b9cd0', '0bcbdbfe-9f27-4110-93e9-c1a90e73961f', 2000.00, 'RWF', '2026-12-18 09:59:47'),
('f95c707a-8363-4135-b928-fb096ff1e829', '69a7eda6-6aea-437a-ac2d-0b26873023c9', '0d011666-1cd5-4601-bace-962ff71b2e78', 'db71d447-d602-46ae-862f-6f8b296ca0cc', 3200.00, 'RWF', '2026-12-22 11:32:10');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` char(36) NOT NULL,
  `full_name` varchar(150) NOT NULL,
  `phone` varchar(25) NOT NULL,
  `email` varchar(190) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `status` enum('active','pending','suspended') NOT NULL DEFAULT 'active',
  `phone_verified_at` datetime DEFAULT NULL,
  `email_verified_at` datetime DEFAULT NULL,
  `last_login_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `phone`, `email`, `password_hash`, `status`, `phone_verified_at`, `email_verified_at`, `last_login_at`, `created_at`, `updated_at`) VALUES
('05257731-5731-40c2-b301-baccba107bcd', 'Test Agency Manager', '0780000000', 'manager@example.com', 'scrypt$32768$8$1$QI8DImmo8NOvyP4uT8j_kw$qk_Xd25YkWJ4G3dzSKI8zAr-K1l-jvoy1lWwevQqrS4TWqIlGozjOf0-TqHfBiWkCj3VgA-G2MexmbiBg_-pdw', 'active', NULL, NULL, '2026-12-18 13:49:23', '2026-12-14 12:57:32', '2026-12-18 11:49:23'),
('2b5674f6-1edf-443e-b6d6-5f295661b339', 'BTSE Seleman', '0795601609', 'btseleman@gmail.com', 'scrypt$32768$8$1$KZXmiUWK6hVHhvzioKukgw$PZSmKbKiauz-YVwU8t3K22vh69JStAg3PlCFMzjGXUJgqF5H6ng82pRFL0oBut7Z2lV1PV37U03BE7i2C_xUEA', 'active', NULL, NULL, '2026-12-18 15:02:08', '2026-12-14 11:32:30', '2026-12-18 13:02:08'),
('a678aa37-5139-4966-8845-a2a9d904ebe0', 'MAMA', '0781547473', NULL, 'scrypt$32768$8$1$dPdJbaABIDKhfzznwpCSmg$nQXBmgCg8YaYoiwrlYsqtYX9l3LThgguL03Iee1McDjceS22DBhotDp61XfPPROqIgRRaPVky5Oo6ARFQhjghg', 'active', NULL, NULL, '2026-12-18 14:16:03', '2026-12-18 10:36:37', '2026-12-18 12:16:03');

-- --------------------------------------------------------

--
-- Table structure for table `user_locations`
--

CREATE TABLE `user_locations` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `country` varchar(100) NOT NULL DEFAULT 'Rwanda',
  `province` varchar(100) DEFAULT NULL,
  `district` varchar(100) DEFAULT NULL,
  `sector` varchar(100) DEFAULT NULL,
  `cell` varchar(100) DEFAULT NULL,
  `village` varchar(100) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `location_source` enum('manual','gps') NOT NULL DEFAULT 'manual',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `user_roles`
--

CREATE TABLE `user_roles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` char(36) NOT NULL,
  `role_id` int(10) UNSIGNED NOT NULL,
  `assigned_by` char(36) DEFAULT NULL,
  `assigned_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_roles`
--

INSERT INTO `user_roles` (`id`, `user_id`, `role_id`, `assigned_by`, `assigned_at`) VALUES
(1, '2b5674f6-1edf-443e-b6d6-5f295661b339', 1, NULL, '2026-12-14 11:32:30'),
(2, '05257731-5731-40c2-b301-baccba107bcd', 2, '2b5674f6-1edf-443e-b6d6-5f295661b339', '2026-12-14 12:57:32'),
(3, 'a678aa37-5139-4966-8845-a2a9d904ebe0', 3, NULL, '2026-12-18 10:36:37');

-- --------------------------------------------------------

--
-- Table structure for table `user_sessions`
--

CREATE TABLE `user_sessions` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `refresh_token_hash` varchar(255) NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_sessions`
--

INSERT INTO `user_sessions` (`id`, `user_id`, `refresh_token_hash`, `ip_address`, `user_agent`, `expires_at`, `revoked_at`, `created_at`) VALUES
('115ce36a-2bb1-4baa-b371-c9c318aadef6', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'fdd7dbf1058766275b37d43fdd62e1a952f764840fc5cffc6a132b15e730dc85', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:57:34', '2026-12-14 14:12:53', '2026-12-14 11:57:34'),
('1c4e52c3-6074-4671-8ce5-1568611a66b7', '2b5674f6-1edf-443e-b6d6-5f295661b339', '206ee945feccdec5bca34bd818ddc80025036807324eb0ffb4160e91784b57ee', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:56:47', '2026-12-14 14:12:53', '2026-12-14 11:56:47'),
('257f72dc-e21b-4284-961a-7c443475def5', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'c74f7657cbd9acb8b194325dbccfad72f21bfe097cec8a194927bbdc516cbcb0', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:18:32', NULL, '2026-12-14 12:18:32'),
('303752c2-2766-42b7-80d9-acb378d3fe1b', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'b87e649e6c3fffe3de248bb1d3990d20a739ce43412d49d6e2c0e17049a12e85', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:01:19', '2026-12-14 14:12:53', '2026-12-14 12:01:19'),
('392122d9-108c-48dd-b296-7a7626c53b93', '2b5674f6-1edf-443e-b6d6-5f295661b339', '8455541eac15ef855ae94903629c0cf847c1b7a1902ad0cbb10082594e4e6b96', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:13:21', NULL, '2026-12-14 12:13:21'),
('40aa3194-6db4-4db5-8f99-f5d73d7ed41a', '2b5674f6-1edf-443e-b6d6-5f295661b339', '35b575c8f6e5d9c00efab229e2d881d5766623cb27201ccbbe7b54fd97d8934b', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:07:58', '2026-12-14 14:12:53', '2026-12-14 12:07:58'),
('4f908edb-fa64-42f0-af67-52ba1edb14e5', '05257731-5731-40c2-b301-baccba107bcd', 'c3f711a7827724923d7136cc706956be5b52bb3599ffa1774c714d0006847248', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0', '2026-12-25 13:49:23', NULL, '2026-12-18 11:49:23'),
('58f76c83-ca93-4c7e-b36b-b0bb3d65295a', '05257731-5731-40c2-b301-baccba107bcd', '78342329f0b84290e1dcae8a4c7a08f2dc8adac82cebdc613bf22fa0d6571ceb', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0', '2026-12-25 12:01:19', '2026-12-18 12:31:39', '2026-12-18 10:01:19'),
('58f90c71-61e1-4668-812e-2769096dd475', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'a77d9991d968973b304f3dc7ecc0882f0efe29b70cbae7cc899a0c16f7e90095', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-25 15:02:08', NULL, '2026-12-18 13:02:08'),
('60c48251-262b-4702-9705-930eed74fbfd', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'd4bb816733d4dc28cd586aceb8885c67e35ac2e87b86c191eaba56b9f2d6eed2', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:02:00', '2026-12-14 14:12:53', '2026-12-14 12:02:00'),
('6e5a20f1-54fa-4a62-97a0-fc5c1761899e', '2b5674f6-1edf-443e-b6d6-5f295661b339', '6c80e9a56d7445109a4ca01120d1e27cd96b9d20b9cfc25a8451ec8976f42c4d', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:55:55', '2026-12-14 14:12:53', '2026-12-14 11:55:55'),
('75b53b6f-4996-4552-ba70-25c0f745c3e4', '2b5674f6-1edf-443e-b6d6-5f295661b339', 'f8f0913b26ce940a7ae49ed987eae1ce741a2e2147e2d9b1fc8d4c7e8141af0f', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:59:09', '2026-12-14 14:12:53', '2026-12-14 11:59:09'),
('7e62bd84-60fe-40dc-9676-1c4f0c899b15', '2b5674f6-1edf-443e-b6d6-5f295661b339', '5f3e4754d4444e9ac187e8a0298a2a4e8125af7ae6420d1f2d5d4c3a6afffd26', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:03:17', '2026-12-14 14:12:53', '2026-12-14 12:03:17'),
('8fd021a7-3a8d-4d80-8b89-06ebe24d986d', '05257731-5731-40c2-b301-baccba107bcd', '93ce1305b410b49b1cab9cab66a88ad74f204daf188252cf4a3d824c62e3a086', '::1', 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/159.0.0.0 Mobile Safari/537.36', '2026-12-25 13:17:40', '2026-12-18 13:20:08', '2026-12-18 11:17:40'),
('903e5dab-23b0-4db9-8b7d-5f52a77499ef', '2b5674f6-1edf-443e-b6d6-5f295661b339', '11f36e80185c50e22a6a21b0feebf2f69e0b50a45370a189a289dbd3da02d958', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 13:54:07', '2026-12-14 14:12:53', '2026-12-14 11:54:07'),
('968b9ce3-b331-4262-b909-a08dd6bf3112', '05257731-5731-40c2-b301-baccba107bcd', '15031ec9a15f7611ec922ded67f7df42b9ebd9db589e577956365b54ce04ef47', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0', '2026-12-21 15:00:12', '2026-12-18 12:01:06', '2026-12-14 13:00:12'),
('a2e2f722-002b-4e23-81b2-9a853fe51a63', '2b5674f6-1edf-443e-b6d6-5f295661b339', '3ec06ce3e0628af590c677f705b0644f257fb8c37463f4f350ff488d9b1d9767', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:01:44', '2026-12-14 14:12:53', '2026-12-14 12:01:44'),
('a3d3017f-336b-4f67-af90-77caa8c1c50e', '2b5674f6-1edf-443e-b6d6-5f295661b339', '55088cd17185a16b5aba49628b5763f1a9ebec7fd4c02b9eece1837fcfb04fa7', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:05:01', '2026-12-14 14:12:53', '2026-12-14 12:05:01'),
('a958ea29-0896-4196-a4af-b04dfd30d8be', '05257731-5731-40c2-b301-baccba107bcd', 'd2fb984f708b7fcd8cf35016be0cd6b579301f4b2e17b00c6625aacf64dcfe2d', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-25 13:32:42', '2026-12-18 14:15:45', '2026-12-18 11:32:42'),
('aede1f05-4bf4-463d-9f36-2909f076b8e5', '2b5674f6-1edf-443e-b6d6-5f295661b339', '19cb4bc566fce6ce20daa826aa90fa3142c300b91e3369b72e09cb509d19c785', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-21 14:20:34', '2026-12-18 13:32:24', '2026-12-14 12:20:34'),
('bd2a26b7-3c4b-45c4-b5cf-9ac8fa5e7775', 'a678aa37-5139-4966-8845-a2a9d904ebe0', 'b1771f39c8f1f558e8675b29fbe0e920b3b22c51ef74d974495faafaf5d9d451', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0', '2026-12-25 12:36:37', '2026-12-18 13:17:24', '2026-12-18 10:36:37'),
('ccba4393-aa10-4578-a352-d5040406e66b', 'a678aa37-5139-4966-8845-a2a9d904ebe0', '235d61b0369a0912e29e6a02052a9d1277abda1bcb69a3512fa2dd7dd708db93', '::1', 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/159.0.0.0 Mobile Safari/537.36', '2026-12-25 13:20:28', '2026-12-18 13:49:13', '2026-12-18 11:20:28'),
('e077e945-e755-4b1b-a366-6e6962c7e54e', 'a678aa37-5139-4966-8845-a2a9d904ebe0', '875bf097dc295586a22442bfc50f6abb2c83e6b982ad3e91def4181e84101d53', '::1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', '2026-12-25 14:16:03', '2026-12-18 15:01:59', '2026-12-18 12:16:03');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admin_invitations`
--
ALTER TABLE `admin_invitations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_admin_invitations_token_hash` (`token_hash`),
  ADD KEY `idx_admin_invitations_agency` (`agency_id`),
  ADD KEY `idx_admin_invitations_status_expiry` (`status`,`expires_at`),
  ADD KEY `fk_admin_invitations_invited_by` (`invited_by`),
  ADD KEY `fk_admin_invitations_accepted_user` (`accepted_user_id`);

--
-- Indexes for table `agencies`
--
ALTER TABLE `agencies`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_agencies_registration_number` (`registration_number`),
  ADD KEY `idx_agencies_status` (`status`),
  ADD KEY `fk_agencies_created_by` (`created_by`),
  ADD KEY `fk_agencies_reviewed_by` (`reviewed_by`);

--
-- Indexes for table `agency_admins`
--
ALTER TABLE `agency_admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_agency_admins_user` (`user_id`),
  ADD KEY `idx_agency_admins_agency_active` (`agency_id`,`is_active`),
  ADD KEY `fk_agency_admins_assigned_by` (`assigned_by`);

--
-- Indexes for table `agency_documents`
--
ALTER TABLE `agency_documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_agency_documents_agency` (`agency_id`),
  ADD KEY `idx_agency_documents_status` (`verification_status`),
  ADD KEY `fk_agency_documents_uploaded_by` (`uploaded_by`),
  ADD KEY `fk_agency_documents_reviewed_by` (`reviewed_by`);

--
-- Indexes for table `agency_payment_methods`
--
ALTER TABLE `agency_payment_methods`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_agency_payment_methods_agency_active` (`agency_id`,`is_active`);

--
-- Indexes for table `agency_route_segment_prices`
--
ALTER TABLE `agency_route_segment_prices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_agency_route_segment_fare` (`route_id`,`from_route_stop_id`,`to_route_stop_id`),
  ADD KEY `idx_agency_route_segment_prices_route` (`route_id`),
  ADD KEY `idx_agency_route_segment_prices_from` (`from_route_stop_id`),
  ADD KEY `idx_agency_route_segment_prices_to` (`to_route_stop_id`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_logs_actor` (`actor_user_id`),
  ADD KEY `idx_audit_logs_entity` (`entity_type`,`entity_id`),
  ADD KEY `idx_audit_logs_created` (`created_at`);

--
-- Indexes for table `auth_tokens`
--
ALTER TABLE `auth_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_auth_tokens_hash` (`token_hash`),
  ADD KEY `idx_auth_tokens_user_type` (`user_id`,`token_type`),
  ADD KEY `idx_auth_tokens_expiry` (`expires_at`);

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_bookings_reference` (`booking_reference`),
  ADD KEY `idx_bookings_user_created` (`user_id`,`created_at`),
  ADD KEY `idx_bookings_trip_status` (`trip_id`,`status`),
  ADD KEY `idx_bookings_boarding_stop` (`boarding_route_stop_id`),
  ADD KEY `idx_bookings_alighting_stop` (`alighting_route_stop_id`);

--
-- Indexes for table `booking_seats`
--
ALTER TABLE `booking_seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_booking_seats_booking_trip_seat` (`booking_id`,`trip_seat_id`),
  ADD KEY `idx_booking_seats_seat_status_expiry` (`trip_seat_id`,`status`,`hold_expires_at`),
  ADD KEY `idx_booking_seats_booking` (`booking_id`);

--
-- Indexes for table `buses`
--
ALTER TABLE `buses`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_buses_plate_number` (`plate_number`),
  ADD KEY `idx_buses_agency_status` (`agency_id`,`status`),
  ADD KEY `fk_buses_created_by` (`created_by`);

--
-- Indexes for table `bus_seats`
--
ALTER TABLE `bus_seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_bus_seats_bus_number` (`bus_id`,`seat_number`),
  ADD KEY `idx_bus_seats_bus_active` (`bus_id`,`is_active`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_notifications_user_status` (`user_id`,`status`),
  ADD KEY `idx_notifications_created` (`created_at`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_payments_provider_reference` (`provider_reference`),
  ADD KEY `idx_payments_booking` (`booking_id`),
  ADD KEY `idx_payments_agency_status` (`agency_id`,`status`),
  ADD KEY `fk_payments_method` (`agency_payment_method_id`);

--
-- Indexes for table `payment_webhook_events`
--
ALTER TABLE `payment_webhook_events`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_payment_webhook_provider_event` (`provider_name`,`event_id`),
  ADD KEY `idx_payment_webhook_payment` (`payment_id`);

--
-- Indexes for table `refunds`
--
ALTER TABLE `refunds`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_refunds_payment` (`payment_id`),
  ADD KEY `idx_refunds_booking` (`booking_id`),
  ADD KEY `idx_refunds_status` (`status`),
  ADD KEY `fk_refunds_requested_by` (`requested_by`),
  ADD KEY `fk_refunds_reviewed_by` (`reviewed_by`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_roles_name` (`name`);

--
-- Indexes for table `routes`
--
ALTER TABLE `routes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_routes_agency_status` (`agency_id`,`status`),
  ADD KEY `idx_routes_origin_destination` (`origin_station_id`,`destination_station_id`),
  ADD KEY `fk_routes_destination_station` (`destination_station_id`),
  ADD KEY `fk_routes_created_by` (`created_by`),
  ADD KEY `idx_routes_agency_generated_status` (`agency_id`,`is_system_generated`,`status`);

--
-- Indexes for table `route_stops`
--
ALTER TABLE `route_stops`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_route_stops_order` (`route_id`,`stop_order`),
  ADD UNIQUE KEY `uq_route_stops_station` (`route_id`,`station_id`),
  ADD KEY `idx_route_stops_station` (`station_id`);

--
-- Indexes for table `stations`
--
ALTER TABLE `stations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_stations_name` (`name`),
  ADD KEY `idx_stations_city` (`city`),
  ADD KEY `idx_stations_active` (`is_active`);

--
-- Indexes for table `tickets`
--
ALTER TABLE `tickets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_tickets_ticket_number` (`ticket_number`),
  ADD UNIQUE KEY `uq_tickets_booking_seat` (`booking_seat_id`),
  ADD KEY `idx_tickets_booking` (`booking_id`),
  ADD KEY `idx_tickets_status` (`status`);

--
-- Indexes for table `trips`
--
ALTER TABLE `trips`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_trips_search` (`departure_at`,`status`),
  ADD KEY `idx_trips_agency` (`agency_id`,`departure_at`),
  ADD KEY `idx_trips_route` (`route_id`),
  ADD KEY `idx_trips_bus` (`bus_id`),
  ADD KEY `fk_trips_created_by` (`created_by`);

--
-- Indexes for table `trip_route_segments`
--
ALTER TABLE `trip_route_segments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_trip_route_segments_order` (`trip_id`,`segment_order`),
  ADD KEY `idx_trip_route_segments_trip` (`trip_id`),
  ADD KEY `idx_trip_route_segments_route` (`route_id`);

--
-- Indexes for table `trip_seats`
--
ALTER TABLE `trip_seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_trip_seats_trip_bus_seat` (`trip_id`,`bus_seat_id`),
  ADD KEY `idx_trip_seats_trip_status` (`trip_id`,`status`),
  ADD KEY `fk_trip_seats_bus_seat` (`bus_seat_id`);

--
-- Indexes for table `trip_segment_prices`
--
ALTER TABLE `trip_segment_prices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_trip_segment_price` (`trip_id`,`from_route_stop_id`,`to_route_stop_id`),
  ADD KEY `idx_segment_price_trip` (`trip_id`),
  ADD KEY `fk_segment_price_from_stop` (`from_route_stop_id`),
  ADD KEY `fk_segment_price_to_stop` (`to_route_stop_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_users_phone` (`phone`),
  ADD UNIQUE KEY `uq_users_email` (`email`),
  ADD KEY `idx_users_status` (`status`);

--
-- Indexes for table `user_locations`
--
ALTER TABLE `user_locations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_locations_user` (`user_id`),
  ADD KEY `idx_user_locations_district` (`country`,`province`,`district`);

--
-- Indexes for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_roles_user_role` (`user_id`,`role_id`),
  ADD KEY `idx_user_roles_role` (`role_id`),
  ADD KEY `fk_user_roles_assigned_by` (`assigned_by`);

--
-- Indexes for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_sessions_refresh_hash` (`refresh_token_hash`),
  ADD KEY `idx_user_sessions_user_expiry` (`user_id`,`expires_at`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `payment_webhook_events`
--
ALTER TABLE `payment_webhook_events`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `user_roles`
--
ALTER TABLE `user_roles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `admin_invitations`
--
ALTER TABLE `admin_invitations`
  ADD CONSTRAINT `fk_admin_invitations_accepted_user` FOREIGN KEY (`accepted_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_admin_invitations_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_admin_invitations_invited_by` FOREIGN KEY (`invited_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `agencies`
--
ALTER TABLE `agencies`
  ADD CONSTRAINT `fk_agencies_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_agencies_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `agency_admins`
--
ALTER TABLE `agency_admins`
  ADD CONSTRAINT `fk_agency_admins_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_agency_admins_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_agency_admins_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `agency_documents`
--
ALTER TABLE `agency_documents`
  ADD CONSTRAINT `fk_agency_documents_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_agency_documents_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_agency_documents_uploaded_by` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `agency_payment_methods`
--
ALTER TABLE `agency_payment_methods`
  ADD CONSTRAINT `fk_agency_payment_methods_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`);

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `fk_audit_logs_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `auth_tokens`
--
ALTER TABLE `auth_tokens`
  ADD CONSTRAINT `fk_auth_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `fk_bookings_alighting_stop` FOREIGN KEY (`alighting_route_stop_id`) REFERENCES `route_stops` (`id`),
  ADD CONSTRAINT `fk_bookings_boarding_stop` FOREIGN KEY (`boarding_route_stop_id`) REFERENCES `route_stops` (`id`),
  ADD CONSTRAINT `fk_bookings_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`),
  ADD CONSTRAINT `fk_bookings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `booking_seats`
--
ALTER TABLE `booking_seats`
  ADD CONSTRAINT `fk_booking_seats_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_booking_seats_trip_seat` FOREIGN KEY (`trip_seat_id`) REFERENCES `trip_seats` (`id`);

--
-- Constraints for table `buses`
--
ALTER TABLE `buses`
  ADD CONSTRAINT `fk_buses_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_buses_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `bus_seats`
--
ALTER TABLE `bus_seats`
  ADD CONSTRAINT `fk_bus_seats_bus` FOREIGN KEY (`bus_id`) REFERENCES `buses` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `fk_payments_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`),
  ADD CONSTRAINT `fk_payments_method` FOREIGN KEY (`agency_payment_method_id`) REFERENCES `agency_payment_methods` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `payment_webhook_events`
--
ALTER TABLE `payment_webhook_events`
  ADD CONSTRAINT `fk_payment_webhook_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `refunds`
--
ALTER TABLE `refunds`
  ADD CONSTRAINT `fk_refunds_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`),
  ADD CONSTRAINT `fk_refunds_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`),
  ADD CONSTRAINT `fk_refunds_requested_by` FOREIGN KEY (`requested_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_refunds_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `routes`
--
ALTER TABLE `routes`
  ADD CONSTRAINT `fk_routes_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_routes_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_routes_destination_station` FOREIGN KEY (`destination_station_id`) REFERENCES `stations` (`id`),
  ADD CONSTRAINT `fk_routes_origin_station` FOREIGN KEY (`origin_station_id`) REFERENCES `stations` (`id`);

--
-- Constraints for table `route_stops`
--
ALTER TABLE `route_stops`
  ADD CONSTRAINT `fk_route_stops_route` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_route_stops_station` FOREIGN KEY (`station_id`) REFERENCES `stations` (`id`);

--
-- Constraints for table `tickets`
--
ALTER TABLE `tickets`
  ADD CONSTRAINT `fk_tickets_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`),
  ADD CONSTRAINT `fk_tickets_booking_seat` FOREIGN KEY (`booking_seat_id`) REFERENCES `booking_seats` (`id`);

--
-- Constraints for table `trips`
--
ALTER TABLE `trips`
  ADD CONSTRAINT `fk_trips_agency` FOREIGN KEY (`agency_id`) REFERENCES `agencies` (`id`),
  ADD CONSTRAINT `fk_trips_bus` FOREIGN KEY (`bus_id`) REFERENCES `buses` (`id`),
  ADD CONSTRAINT `fk_trips_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_trips_route` FOREIGN KEY (`route_id`) REFERENCES `routes` (`id`);

--
-- Constraints for table `trip_seats`
--
ALTER TABLE `trip_seats`
  ADD CONSTRAINT `fk_trip_seats_bus_seat` FOREIGN KEY (`bus_seat_id`) REFERENCES `bus_seats` (`id`),
  ADD CONSTRAINT `fk_trip_seats_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `trip_segment_prices`
--
ALTER TABLE `trip_segment_prices`
  ADD CONSTRAINT `fk_segment_price_from_stop` FOREIGN KEY (`from_route_stop_id`) REFERENCES `route_stops` (`id`),
  ADD CONSTRAINT `fk_segment_price_to_stop` FOREIGN KEY (`to_route_stop_id`) REFERENCES `route_stops` (`id`),
  ADD CONSTRAINT `fk_segment_price_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips` (`id`);

--
-- Constraints for table `user_locations`
--
ALTER TABLE `user_locations`
  ADD CONSTRAINT `fk_user_locations_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_roles`
--
ALTER TABLE `user_roles`
  ADD CONSTRAINT `fk_user_roles_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`),
  ADD CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD CONSTRAINT `fk_user_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
