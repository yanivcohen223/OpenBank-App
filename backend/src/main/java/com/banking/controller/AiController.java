package com.banking.controller;

import com.banking.model.ChatConversation;
import com.banking.model.ChatMessage;
import com.banking.model.User;
import com.banking.service.ChatService;
import com.banking.service.InvestmentAdvisor;
import com.banking.service.SwitchableChatLanguageModel;
import com.banking.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * REST endpoints for the AI investment assistant: managing chat conversations
 * and messages, relaying prompts to the LLM, and switching the active model
 * provider at runtime.
 */
@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final InvestmentAdvisor investmentAdvisor;
    private final SwitchableChatLanguageModel switchableModel;
    private final ChatService chatService;
    private final UserService userService;

    public AiController(InvestmentAdvisor investmentAdvisor, SwitchableChatLanguageModel switchableModel,
            ChatService chatService, UserService userService) {
        this.investmentAdvisor = investmentAdvisor;
        this.switchableModel = switchableModel;
        this.chatService = chatService;
        this.userService = userService;
    }

    private User getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String email = authentication.getName();
        return userService.findByEmail(email).orElseThrow(() -> new RuntimeException("User not found"));
    }

    @GetMapping("/conversations")
    public ResponseEntity<List<ChatConversation>> getUserConversations() {
        User user = getAuthenticatedUser();
        return ResponseEntity.ok(chatService.getUserConversations(user.getId()));
    }

    @PostMapping("/conversations")
    public ResponseEntity<ChatConversation> createConversation(@RequestBody Map<String, String> payload) {
        User user = getAuthenticatedUser();
        String message = payload.getOrDefault("message", "New Conversation");
        return ResponseEntity.ok(chatService.createConversation(user.getId(), message));
    }

    @DeleteMapping("/conversations/{id}")
    public ResponseEntity<Void> deleteConversation(@PathVariable Long id) {
        User user = getAuthenticatedUser();
        chatService.deleteConversation(id, user.getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/conversations/{id}/messages")
    public ResponseEntity<List<ChatMessage>> getConversationMessages(@PathVariable Long id) {
        User user = getAuthenticatedUser();
        return ResponseEntity.ok(chatService.getMessages(id, user.getId()));
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, Object> payload) {
        User user = getAuthenticatedUser();
        String userMessage = (String) payload.get("message");
        Long conversationId = payload.get("conversationId") != null
                ? Long.valueOf(payload.get("conversationId").toString())
                : null;

        // Create conversation if new
        if (conversationId == null) {
            ChatConversation newConv = chatService.createConversation(user.getId(), userMessage);
            conversationId = newConv.getId();
        }

        // Persist User Message
        chatService.addMessage(conversationId, user.getId(), userMessage, ChatMessage.SenderType.USER);

        // Get AI Response
        String aiResponse = investmentAdvisor.chat(userMessage);

        // Persist Bot Message
        chatService.addMessage(conversationId, user.getId(), aiResponse, ChatMessage.SenderType.BOT);

        Map<String, Object> response = new HashMap<>();
        response.put("response", aiResponse);
        response.put("conversationId", conversationId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/provider")
    public ResponseEntity<Map<String, String>> setProvider(@RequestBody Map<String, String> payload) {
        String provider = payload.get("provider");
        if (provider != null) {
            try {
                switchableModel.setProvider(provider);
                Map<String, String> response = new HashMap<>();
                response.put("message", "Switched to " + provider);
                response.put("currentProvider", switchableModel.getCurrentProvider());
                return ResponseEntity.ok(response);
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
        }
        return ResponseEntity.badRequest().body(Map.of("error", "Provider is required"));
    }

    @GetMapping("/provider")
    public ResponseEntity<Map<String, String>> getProvider() {
        Map<String, String> response = new HashMap<>();
        response.put("provider", switchableModel.getCurrentProvider());
        return ResponseEntity.ok(response);
    }
}
