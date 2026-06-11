package com.banking.service;

import com.banking.dto.TransferRequest;
import com.banking.exception.InsufficientFundsException;
import com.banking.exception.InvalidOtpException;
import com.banking.exception.InvalidTransferException;
import com.banking.exception.UnauthorizedOperationException;
import com.banking.model.Account;
import com.banking.model.Transaction;
import com.banking.model.User;
import com.banking.repository.AccountRepository;
import com.banking.repository.TransactionRepository;
import com.banking.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class TransactionServiceTest {

    private static final String SENDER_EMAIL = "sender@bank.com";

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuditLogService auditLogService;

    @InjectMocks
    private TransactionService transactionService;

    private User sender;
    private User receiver;
    private Account senderAccount;
    private Account receiverAccount;

    @BeforeEach
    void setUp() {
        sender = new User();
        sender.setId(1L);
        sender.setEmail(SENDER_EMAIL);
        sender.setOtpCode("123456");
        sender.setOtpExpiry(LocalDateTime.now().plusMinutes(5));

        receiver = new User();
        receiver.setId(2L);
        receiver.setEmail("receiver@bank.com");

        senderAccount = new Account();
        senderAccount.setAccountNumber("1111111111");
        senderAccount.setBalance(new BigDecimal("500.00"));
        senderAccount.setUser(sender);

        receiverAccount = new Account();
        receiverAccount.setAccountNumber("2222222222");
        receiverAccount.setBalance(new BigDecimal("100.00"));
        receiverAccount.setUser(receiver);
    }

    private TransferRequest request(String amount, String otp) {
        return TransferRequest.builder()
                .senderAccountNumber("1111111111")
                .receiverAccountNumber("2222222222")
                .amount(new BigDecimal(amount))
                .otpCode(otp)
                .build();
    }

    private void stubAccounts() {
        when(userRepository.findByEmail(SENDER_EMAIL)).thenReturn(Optional.of(sender));
        when(accountRepository.findByAccountNumber("1111111111")).thenReturn(Optional.of(senderAccount));
        when(accountRepository.findByAccountNumber("2222222222")).thenReturn(Optional.of(receiverAccount));
        // The locking re-fetch is only reached on the happy path; lenient so
        // failure-path tests don't trip strict-stubbing.
        lenient().when(accountRepository.findByAccountNumberForUpdate("1111111111"))
                .thenReturn(Optional.of(senderAccount));
        lenient().when(accountRepository.findByAccountNumberForUpdate("2222222222"))
                .thenReturn(Optional.of(receiverAccount));
    }

    @Test
    void transfer_WithValidOtp_MovesMoneyAndRecordsTransaction() {
        stubAccounts();

        transactionService.transfer(SENDER_EMAIL, request("150.00", "123456"));

        assertEquals(new BigDecimal("350.00"), senderAccount.getBalance());
        assertEquals(new BigDecimal("250.00"), receiverAccount.getBalance());
        verify(accountRepository).save(senderAccount);
        verify(accountRepository).save(receiverAccount);

        ArgumentCaptor<Transaction> captor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository).save(captor.capture());
        Transaction saved = captor.getValue();
        assertEquals("1111111111", saved.getSenderAccountNumber());
        assertEquals("2222222222", saved.getReceiverAccountNumber());
        assertEquals(new BigDecimal("150.00"), saved.getAmount());

        verify(auditLogService).log(eq("TRANSFER_SUCCESS"), eq(SENDER_EMAIL), anyString());
    }

    @Test
    void transfer_ConsumesOtpAfterUse() {
        stubAccounts();

        transactionService.transfer(SENDER_EMAIL, request("10.00", "123456"));

        assertNull(sender.getOtpCode(), "OTP must be cleared after successful use");
        verify(userRepository).save(sender);
    }

    @Test
    void transfer_WithInsufficientFunds_ThrowsAndDoesNotMoveMoney() {
        stubAccounts();

        InsufficientFundsException ex = assertThrows(InsufficientFundsException.class,
                () -> transactionService.transfer(SENDER_EMAIL, request("9999.00", "123456")));

        assertEquals("Insufficient funds", ex.getMessage());
        assertEquals(new BigDecimal("500.00"), senderAccount.getBalance());
        assertEquals(new BigDecimal("100.00"), receiverAccount.getBalance());
        verify(transactionRepository, never()).save(any());
        verify(auditLogService).log(eq("TRANSFER_FAILED"), eq(SENDER_EMAIL), anyString());
    }

    @Test
    void transfer_WithInvalidOtp_Throws() {
        stubAccounts();

        InvalidOtpException ex = assertThrows(InvalidOtpException.class,
                () -> transactionService.transfer(SENDER_EMAIL, request("10.00", "000000")));

        assertEquals("Invalid verification code", ex.getMessage());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void transfer_WithExpiredOtp_Throws() {
        sender.setOtpExpiry(LocalDateTime.now().minusMinutes(1));
        stubAccounts();

        InvalidOtpException ex = assertThrows(InvalidOtpException.class,
                () -> transactionService.transfer(SENDER_EMAIL, request("10.00", "123456")));

        assertEquals("Verification code expired", ex.getMessage());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void transfer_WithoutActiveOtpSession_Throws() {
        sender.setOtpCode(null);
        sender.setOtpExpiry(null);
        stubAccounts();

        InvalidOtpException ex = assertThrows(InvalidOtpException.class,
                () -> transactionService.transfer(SENDER_EMAIL, request("10.00", "123456")));

        assertEquals("No active verification session found.", ex.getMessage());
    }

    @Test
    void transfer_BetweenOwnAccounts_SkipsOtp() {
        sender.setOtpCode(null);
        sender.setOtpExpiry(null);
        receiverAccount.setUser(sender); // both accounts belong to the sender
        stubAccounts();

        transactionService.transfer(SENDER_EMAIL, request("50.00", null));

        assertEquals(new BigDecimal("450.00"), senderAccount.getBalance());
        verify(transactionRepository).save(any(Transaction.class));
    }

    @Test
    void transfer_AutoVerifiedString_DoesNotBypassOtp() {
        // Regression: the client used to skip OTP by sending otpCode="AUTO_VERIFIED"
        sender.setOtpCode(null);
        sender.setOtpExpiry(null);
        stubAccounts();

        assertThrows(InvalidOtpException.class,
                () -> transactionService.transfer(SENDER_EMAIL, request("50.00", "AUTO_VERIFIED")));

        assertEquals(new BigDecimal("500.00"), senderAccount.getBalance());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void transfer_ToSelf_Throws() {
        when(userRepository.findByEmail(SENDER_EMAIL)).thenReturn(Optional.of(sender));
        when(accountRepository.findByAccountNumber("1111111111")).thenReturn(Optional.of(senderAccount));

        TransferRequest selfTransfer = TransferRequest.builder()
                .senderAccountNumber("1111111111")
                .receiverAccountNumber("1111111111")
                .amount(new BigDecimal("10.00"))
                .otpCode("123456")
                .build();

        InvalidTransferException ex = assertThrows(InvalidTransferException.class,
                () -> transactionService.transfer(SENDER_EMAIL, selfTransfer));

        assertEquals("Cannot transfer to self", ex.getMessage());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void transfer_FromAccountOwnedByAnotherUser_Throws() {
        Account foreignAccount = new Account();
        foreignAccount.setAccountNumber("1111111111");
        foreignAccount.setBalance(new BigDecimal("500.00"));
        foreignAccount.setUser(receiver); // owned by someone else

        when(userRepository.findByEmail(SENDER_EMAIL)).thenReturn(Optional.of(sender));
        when(accountRepository.findByAccountNumber("1111111111")).thenReturn(Optional.of(foreignAccount));

        UnauthorizedOperationException ex = assertThrows(UnauthorizedOperationException.class,
                () -> transactionService.transfer(SENDER_EMAIL, request("10.00", "123456")));

        assertEquals("Unauthorized transfer source", ex.getMessage());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void transfer_ReceiverResolvedByEmail_WhenAccountNumberUnknown() {
        when(userRepository.findByEmail(SENDER_EMAIL)).thenReturn(Optional.of(sender));
        when(accountRepository.findByAccountNumber("1111111111")).thenReturn(Optional.of(senderAccount));
        when(accountRepository.findByAccountNumber("receiver@bank.com")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("receiver@bank.com")).thenReturn(Optional.of(receiver));
        when(accountRepository.findByUserId(2L)).thenReturn(List.of(receiverAccount));
        when(accountRepository.findByAccountNumberForUpdate("1111111111")).thenReturn(Optional.of(senderAccount));
        when(accountRepository.findByAccountNumberForUpdate("2222222222")).thenReturn(Optional.of(receiverAccount));

        TransferRequest byEmail = TransferRequest.builder()
                .senderAccountNumber("1111111111")
                .receiverAccountNumber("receiver@bank.com")
                .amount(new BigDecimal("25.00"))
                .otpCode("123456")
                .build();

        transactionService.transfer(SENDER_EMAIL, byEmail);

        assertEquals(new BigDecimal("125.00"), receiverAccount.getBalance());
        verify(transactionRepository).save(any(Transaction.class));
    }
}
