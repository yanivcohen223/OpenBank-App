package com.banking.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "chat_conversations")
public class ChatConversation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String title;

    @Column(name = "started_at")
    private LocalDateTime startedAt = LocalDateTime.now();

    @OneToMany(mappedBy = "conversation", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ChatMessage> messages = new ArrayList<>();

    public ChatConversation() {
    }

    public ChatConversation(Long id, User user, String title, LocalDateTime startedAt, List<ChatMessage> messages) {
        this.id = id;
        this.user = user;
        this.title = title;
        this.startedAt = startedAt;
        this.messages = messages != null ? messages : new ArrayList<>();
    }

    public static ChatConversationBuilder builder() {
        return new ChatConversationBuilder();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(LocalDateTime startedAt) {
        this.startedAt = startedAt;
    }

    public List<ChatMessage> getMessages() {
        return messages;
    }

    public void setMessages(List<ChatMessage> messages) {
        this.messages = messages;
    }

    public static class ChatConversationBuilder {
        private Long id;
        private User user;
        private String title;
        private LocalDateTime startedAt = LocalDateTime.now();
        private List<ChatMessage> messages = new ArrayList<>();

        ChatConversationBuilder() {
        }

        public ChatConversationBuilder id(Long id) {
            this.id = id;
            return this;
        }

        public ChatConversationBuilder user(User user) {
            this.user = user;
            return this;
        }

        public ChatConversationBuilder title(String title) {
            this.title = title;
            return this;
        }

        public ChatConversationBuilder startedAt(LocalDateTime startedAt) {
            this.startedAt = startedAt;
            return this;
        }

        public ChatConversationBuilder messages(List<ChatMessage> messages) {
            this.messages = messages;
            return this;
        }

        public ChatConversation build() {
            return new ChatConversation(id, user, title, startedAt, messages);
        }
    }
}
