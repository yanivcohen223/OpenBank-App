package com.banking.service;

import com.banking.model.ChatConversation;
import com.banking.model.ChatMessage;
import com.banking.model.User;
import com.banking.repository.ChatConversationRepository;
import com.banking.repository.ChatMessageRepository;
import com.banking.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Persistence for AI chat: conversations and their messages, always
 * scoped to the owning user.
 */
@Service
@Transactional
public class ChatService {

    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final UserRepository userRepository;

    public ChatService(ChatConversationRepository conversationRepository, ChatMessageRepository messageRepository,
            UserRepository userRepository) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
    }

    public ChatConversation createConversation(Long userId, String initialMessage) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Generate a simple title from the first few words, max 30 chars
        String title = initialMessage.length() > 30 ? initialMessage.substring(0, 30) + "..." : initialMessage;

        ChatConversation conversation = ChatConversation.builder()
                .user(user)
                .title(title)
                .startedAt(LocalDateTime.now())
                .build();

        return conversationRepository.save(conversation);
    }

    public List<ChatConversation> getUserConversations(Long userId) {
        return conversationRepository.findByUserIdOrderByStartedAtDesc(userId);
    }

    // Doubles as the ownership check — every read/write path goes through here.
    public ChatConversation getConversation(Long conversationId, Long userId) {
        ChatConversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new RuntimeException("Conversation not found"));

        if (!conversation.getUser().getId().equals(userId)) {
            throw new RuntimeException("Unauthorized access to conversation");
        }
        return conversation;
    }

    public void deleteConversation(Long conversationId, Long userId) {
        ChatConversation conversation = getConversation(conversationId, userId);
        conversationRepository.delete(conversation);
    }

    public ChatMessage addMessage(Long conversationId, Long userId, String content, ChatMessage.SenderType sender) {
        ChatConversation conversation = getConversation(conversationId, userId);

        ChatMessage message = ChatMessage.builder()
                .conversation(conversation)
                .sender(sender)
                .message(content)
                .sentAt(LocalDateTime.now())
                .build();

        return messageRepository.save(message);
    }

    public List<ChatMessage> getMessages(Long conversationId, Long userId) {
        ChatConversation conversation = getConversation(conversationId, userId);
        return messageRepository.findByConversationIdOrderBySentAtAsc(conversationId);
    }
}
